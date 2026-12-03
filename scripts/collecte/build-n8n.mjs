/**
 * Generate n8n/kebetube-collecte.json from core.mjs and sources.json, so the workflow and the
 * tested code cannot drift. Run `npm run collecte:n8n` after any change; a test checks it.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
export const OUTPUT = new URL('../../n8n/kebetube-collecte.json', import.meta.url);

export function buildWorkflow() {
  const sources = JSON.parse(read('./sources.json'));
  const channels = sources.channels.filter((c) => c.enabled && c.channelId);
  const feeds = [
    ...channels.map((c) => ({
      kind: 'youtube',
      name: c.name,
      category: c.category,
      mode: c.mode,
      url: `https://www.youtube.com/feeds/videos.xml?channel_id=${c.channelId}`,
    })),
    ...sources.media.map((m) => ({ kind: 'media', ...m })),
    { kind: 'google-trends', ...sources.googleTrends },
  ];
  const { lookbackHours, maxVideos, maxPending, maxPerChannel, maxPerTopic, reservedDirect, minRatio, minViews } = sources;
  const chart = sources.youtubeTrending;

  const fixedIds = channels.map((c) => c.channelId);
  const core = read('./core.mjs').replace(/^export /gm, '');
  // Chart channels of the day, sent to the app, which answers with every channel still charting.
  const channelsCode =
    core +
    `
const fixedIds = ${JSON.stringify(fixedIds)};
const trending = parseYouTubeTrending($('${chart.name}').first().json, { now: new Date(), maxAgeDays: ${chart.maxAgeDays} });
return [{ json: { channels: trendingChannels(trending, fixedIds) } }];
`;
  // Discovery down (app error): the fixed list alone.
  const sourcesCode =
    core +
    `
const fixed = ${JSON.stringify(feeds, null, 2)};
const stored = $('Enregistrer les chaînes').first().json;
const feeds = [...fixed, ...discoveredFeeds(stored && stored.channels, ${JSON.stringify(fixedIds)})];
return feeds.map((json) => ({ json }));
`;
  // Shared by both Code nodes: turn the raw responses into videos and signals.
  const readFeeds = `
const feeds = $('Sources').all().map((i) => i.json);
const videos = [];
const signals = [];
$input.all().forEach((item, index) => {
  const feed = feeds[item.pairedItem?.item ?? index];
  const xml = item.json.data;
  if (!feed || typeof xml !== 'string') return; // flux en panne : on continue sans lui
  if (feed.kind === 'youtube') {
    videos.push(...parseYouTubeFeed(xml).map((v) => ({ ...v, channel: feed.name, category: feed.category, mode: feed.mode })));
  } else {
    signals.push(...parseRssFeed(xml).map((s) => ({ ...s, source: feed.name, kind: feed.kind })));
  }
});`;
  const selectCode =
    read('./core.mjs').replace(/^export /gm, '') +
    readFeeds +
    `
if (videos.length === 0) throw new Error('Aucune vidéo lue : flux RSS YouTube en panne ?');
const { known, pending } = $('File d’attente').first().json;
const slots = freeSlots({ maxVideos: ${maxVideos}, maxPending: ${maxPending}, pending });
// Tendances en panne (clé absente, quota) : l'élément porte une erreur, la liste reste vide.
const trending = parseYouTubeTrending($('${chart.name}').first().json, { now: new Date(), maxAgeDays: ${chart.maxAgeDays} });
const candidates = selectCandidates({ videos, signals, trending, now: new Date(), known, maxVideos: slots, ...${JSON.stringify({ lookbackHours, maxPerChannel, maxPerTopic, reservedDirect, minRatio, minViews, maxTrending: chart.maxPerRun, reservedTrending: chart.reservedPerRun })} });
const autoPublish = { now: new Date(), ...${JSON.stringify(sources.autoPublish)} };
return candidates.map((c) => ({ json: toIngestPayload(c, autoPublish) }));
`;
  const topicsCode =
    read('./core.mjs').replace(/^export /gm, '') +
    readFeeds +
    `
// Pluggable inputs (X…): counted in the subjects only, under the social rule of core.mjs.
signals.push(...externalSignals($('Signaux externes').first().json));
return [{ json: { topics: confirmedTopics({ videos, signals, now: new Date(), lookbackHours: ${lookbackHours} }) } }];
`;

  const node = (id, name, type, typeVersion, x, parameters, extra = {}) => ({
    id,
    name,
    type: `n8n-nodes-base.${type}`,
    typeVersion,
    position: [x, 0],
    parameters,
    ...extra,
  });

  return {
    name: 'kebetube-collecte',
    nodes: [
      node('horaire', '11 h et 18 h (Dakar)', 'scheduleTrigger', 1.2, 0, {
        rule: { interval: [{ field: 'cronExpression', expression: '0 11,18 * * *' }] },
      }),
      // A failure here stops the run: without the queue we could flood the curators.
      node('file', 'File d’attente', 'httpRequest', 4.2, 110, {
        url: 'https://VOTRE-INSTANCE/api/ingest/queue',
        authentication: 'genericCredentialType',
        genericAuthType: 'httpHeaderAuth',
        options: { timeout: 30000 },
      }),
      // 1 quota unit. The key is set at import time, never in this public repository.
      node(
        'tendances',
        chart.name,
        'httpRequest',
        4.2,
        165,
        {
          url: 'https://www.googleapis.com/youtube/v3/videos',
          sendQuery: true,
          queryParameters: {
            parameters: [
              { name: 'part', value: 'snippet,statistics' },
              { name: 'chart', value: 'mostPopular' },
              { name: 'regionCode', value: chart.regionCode },
              { name: 'maxResults', value: String(chart.maxResults) },
              { name: 'key', value: 'VOTRE-CLE-YOUTUBE' },
            ],
          },
          options: { timeout: 20000 },
        },
        { onError: 'continueRegularOutput', position: [165, 200] },
      ),
      node('chaines', 'Chaînes du jour', 'code', 2, 190, { jsCode: channelsCode }, { position: [190, 200] }),
      node(
        'envoi-chaines',
        'Enregistrer les chaînes',
        'httpRequest',
        4.2,
        205,
        {
          method: 'POST',
          url: 'https://VOTRE-INSTANCE/api/ingest/channels',
          authentication: 'genericCredentialType',
          genericAuthType: 'httpHeaderAuth',
          sendBody: true,
          specifyBody: 'json',
          jsonBody: '={{ JSON.stringify($json) }}',
          options: { timeout: 30000 },
        },
        { onError: 'continueRegularOutput', position: [205, 400] },
      ),
      // Posts sent by pluggable inputs (docs/prd-collecte-x.md); down: the collection goes on without them.
      node(
        'signaux',
        'Signaux externes',
        'httpRequest',
        4.2,
        212,
        {
          url: 'https://VOTRE-INSTANCE/api/ingest/signals?hours=48',
          authentication: 'genericCredentialType',
          genericAuthType: 'httpHeaderAuth',
          options: { timeout: 30000 },
        },
        { onError: 'continueRegularOutput', position: [212, 400] },
      ),
      node('sources', 'Sources', 'code', 2, 220, { jsCode: sourcesCode }),
      node(
        'flux',
        'Lire les flux',
        'httpRequest',
        4.2,
        440,
        {
          url: '={{ $json.url }}',
          sendHeaders: true,
          headerParameters: { parameters: [{ name: 'User-Agent', value: 'KebetubeCollecte/1.0' }] },
          options: {
            timeout: 20000,
            batching: { batch: { batchSize: 5, batchInterval: 1000 } },
            response: { response: { responseFormat: 'text', outputPropertyName: 'data' } },
          },
        },
        { onError: 'continueRegularOutput' },
      ),
      node('tri', 'Trier', 'code', 2, 660, { jsCode: selectCode }),
      node(
        'envoi',
        'Proposer à Kebetube',
        'httpRequest',
        4.2,
        880,
        {
          method: 'POST',
          url: 'https://VOTRE-INSTANCE/api/ingest/video',
          authentication: 'genericCredentialType',
          genericAuthType: 'httpHeaderAuth',
          sendBody: true,
          specifyBody: 'json',
          jsonBody: '={{ JSON.stringify($json) }}',
          options: { timeout: 30000, batching: { batch: { batchSize: 1, batchInterval: 1500 } } },
        },
        { onError: 'continueRegularOutput' },
      ),
      node('sujets', 'Sujets confirmés', 'code', 2, 660, { jsCode: topicsCode }, { position: [660, 200] }),
      node(
        'envoi-sujets',
        'Enregistrer les sujets',
        'httpRequest',
        4.2,
        880,
        {
          method: 'POST',
          url: 'https://VOTRE-INSTANCE/api/ingest/topics',
          authentication: 'genericCredentialType',
          genericAuthType: 'httpHeaderAuth',
          sendBody: true,
          specifyBody: 'json',
          jsonBody: '={{ JSON.stringify($json) }}',
          options: { timeout: 30000 },
        },
        { position: [880, 200] },
      ),
    ],
    connections: {
      '11 h et 18 h (Dakar)': { main: [[{ node: 'File d’attente', type: 'main', index: 0 }]] },
      'File d’attente': { main: [[{ node: chart.name, type: 'main', index: 0 }]] },
      [chart.name]: { main: [[{ node: 'Chaînes du jour', type: 'main', index: 0 }]] },
      'Chaînes du jour': { main: [[{ node: 'Enregistrer les chaînes', type: 'main', index: 0 }]] },
      'Enregistrer les chaînes': { main: [[{ node: 'Signaux externes', type: 'main', index: 0 }]] },
      'Signaux externes': { main: [[{ node: 'Sources', type: 'main', index: 0 }]] },
      Sources: { main: [[{ node: 'Lire les flux', type: 'main', index: 0 }]] },
      'Lire les flux': {
        main: [
          [
            { node: 'Trier', type: 'main', index: 0 },
            { node: 'Sujets confirmés', type: 'main', index: 0 },
          ],
        ],
      },
      'Sujets confirmés': { main: [[{ node: 'Enregistrer les sujets', type: 'main', index: 0 }]] },
      Trier: { main: [[{ node: 'Proposer à Kebetube', type: 'main', index: 0 }]] },
    },
    settings: { executionOrder: 'v1', timezone: 'Africa/Dakar' },
    active: false,
  };
}

export const serialize = (workflow) => JSON.stringify(workflow, null, 2) + '\n';

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(OUTPUT, serialize(buildWorkflow()));
  console.log('✓ n8n/kebetube-collecte.json');
}
