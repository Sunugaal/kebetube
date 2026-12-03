/**
 * Run the collection once, outside n8n.
 *
 *   npm run collecte                 dry run: prints what would be proposed
 *   npm run collecte -- --push       sends it to POST /api/ingest/video and /api/ingest/topics
 *
 * --push needs KEBETUBE_BASE_URL and KEBETUBE_API_KEY in the environment. YOUTUBE_API_KEY adds the
 * YouTube Senegal chart (1 quota unit); without it the chart is skipped.
 */
import { setDefaultResultOrder } from 'node:dns';
import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import {
  confirmedTopics,
  freeSlots,
  parseRssFeed,
  parseYouTubeFeed,
  parseYouTubeTrending,
  selectCandidates,
  toIngestPayload,
  trendingChannels,
  discoveredFeeds,
} from './core.mjs';

interface Channel {
  name: string;
  channelId: string | null;
  category: string;
  mode: string;
  enabled: boolean;
}

interface Feed {
  name: string;
  url: string;
}

interface Sources {
  lookbackHours: number;
  maxVideos: number;
  maxPending: number;
  maxPerChannel: number;
  maxPerTopic: number;
  reservedDirect: number;
  minRatio: number;
  minViews: number;
  channels: Channel[];
  media: Feed[];
  googleTrends: Feed;
  autoPublish: { maxAgeDays: number; maxTrendingRank: number; minConfirmations: number };
  youtubeTrending: { name: string; regionCode: string; maxResults: number; maxAgeDays: number; maxPerRun: number; reservedPerRun: number };
}

// The YouTube key is refused over IPv6 on this host (403): try IPv4 first.
setDefaultResultOrder('ipv4first');

const { values } = parseArgs({
  options: { push: { type: 'boolean', default: false } },
});

async function fetchText(name: string, url: string): Promise<string> {
  try {
    const res = await fetch(url, {
      headers: { 'user-agent': 'KebetubeCollecte/1.0' },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } catch (err) {
    console.error(`✗ ${name} : ${err instanceof Error ? err.message : String(err)}`);
    return '';
  }
}

const sources: Sources = JSON.parse(await readFile(new URL('./sources.json', import.meta.url), 'utf8'));
const channels = sources.channels.filter((c) => c.channelId && c.enabled);

const chart = sources.youtubeTrending;
const youtubeKey = process.env.YOUTUBE_API_KEY ?? '';
let trending: ReturnType<typeof parseYouTubeTrending> = [];
if (youtubeKey) {
  const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&chart=mostPopular&regionCode=${chart.regionCode}&maxResults=${chart.maxResults}&key=${encodeURIComponent(youtubeKey)}`;
  const text = await fetchText(chart.name, url);
  trending = text ? parseYouTubeTrending(JSON.parse(text), { now: new Date(), maxAgeDays: chart.maxAgeDays }) : [];
} else {
  console.error(`✗ ${chart.name} : YOUTUBE_API_KEY absente, tendances ignorées`);
}

const base = process.env.KEBETUBE_BASE_URL?.replace(/\/$/, '') ?? '';
const key = process.env.KEBETUBE_API_KEY ?? '';
// Discovered channels (still charting in the last 30 days), stored by the app; without --push only today's.
const fixedIds = channels.map((c) => c.channelId as string);
let discovered: unknown[] = trendingChannels(trending, fixedIds);
if (values.push && base && key) {
  try {
    const res = await fetch(`${base}/api/ingest/channels`, {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ channels: discovered }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    discovered = ((await res.json()) as { channels: unknown[] }).channels;
  } catch (err) {
    console.error(`✗ chaînes découvertes : ${err instanceof Error ? err.message : String(err)}`);
  }
}
const feedList = [
  ...channels.map((c) => ({ name: c.name, category: c.category, mode: c.mode, url: `https://www.youtube.com/feeds/videos.xml?channel_id=${c.channelId}` })),
  ...discoveredFeeds(discovered, fixedIds),
];

const videos = (
  await Promise.all(
    feedList.map(async (f) => parseYouTubeFeed(await fetchText(f.name, f.url)).map((v) => ({ ...v, channel: f.name, category: f.category, mode: f.mode }))),
  )
).flat();

const signals = (
  await Promise.all(
    [...sources.media.map((m) => ({ ...m, kind: 'media' })), { ...sources.googleTrends, kind: 'google-trends' }].map(
      async (f) => parseRssFeed(await fetchText(f.name, f.url)).map((i) => ({ ...i, source: f.name, kind: f.kind })),
    ),
  )
).flat();

let queue: { known: string[]; pending: number } = { known: [], pending: 0 };
if (values.push) {
  if (!base || !key) {
    console.error('✗ --push demande KEBETUBE_BASE_URL et KEBETUBE_API_KEY.');
    process.exit(1);
  }
  const res = await fetch(`${base}/api/ingest/queue`, {
    headers: { authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    console.error(`✗ file d’attente : HTTP ${res.status}`);
    process.exit(1);
  }
  queue = (await res.json()) as typeof queue;
}

const now = new Date();
const candidates = selectCandidates({
  ...sources,
  maxVideos: freeSlots({ ...sources, pending: queue.pending }),
  known: queue.known,
  videos,
  signals,
  trending,
  maxTrending: chart.maxPerRun,
  reservedTrending: chart.reservedPerRun,
  now,
});
const topics = confirmedTopics({ videos, signals, now, lookbackHours: sources.lookbackHours });
const autoPublish = { now, ...sources.autoPublish };

console.log(`${channels.length} chaînes fixes + ${feedList.length - channels.length} découvertes, ${videos.length} vidéos lues, ${signals.length} signaux, ${trending.length} vidéos en tendance retenues`);
if (values.push) console.log(`${queue.pending} en attente de curation (arrêt à ${sources.maxPending})`);
console.log(`\nSujets confirmés par au moins deux sources :`);
for (const t of topics) console.log(`- ${t.words.join(' ')} (${t.sources.join(', ')}) : ${t.titles[0]}`);
console.log(`\nVidéos proposées (${candidates.length}) :`);
for (const c of candidates) {
  const payload = toIngestPayload(c, autoPublish);
  console.log(`- ${'autoPublish' in payload ? '[publication auto] ' : ''}[${c.category}] ${c.title} — ${c.url} — ${payload.moderationReason}`);
}

if (values.push) {
  let failed = 0;
  try {
    const res = await fetch(`${base}/api/ingest/topics`, {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ topics }),
      signal: AbortSignal.timeout(30_000),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`HTTP ${res.status} ${text.slice(0, 200)}`);
    console.log(`\nSujets : ${text}`);
  } catch (err) {
    process.exitCode = 1;
    console.error(`✗ sujets : ${err instanceof Error ? err.message : String(err)}`);
  }
  for (const c of candidates) {
    try {
      const res = await fetch(`${base}/api/ingest/video`, {
        method: 'POST',
        headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body: JSON.stringify(toIngestPayload(c, autoPublish)),
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
    } catch (err) {
      failed += 1;
      console.error(`✗ ${c.url} : ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  console.log(`\n${candidates.length - failed} envoyées, ${failed} en échec`);
  if (failed > 0) process.exitCode = 1;
} else {
  console.log('\nEssai à blanc : rien n’a été envoyé (ajouter --push).');
}
