import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseTopics } from '../../src/lib/topics';
import { OUTPUT, buildWorkflow, serialize } from './build-n8n.mjs';
import {
  confirmedTopics,
  externalSignals,
  freeSlots,
  isExcluded,
  isSensitive,
  charterLevel,
  keywords,
  parseRssFeed,
  parseYouTubeFeed,
  parseYouTubeTrending,
  selectCandidates,
  sharedKeywords,
  toIngestPayload,
  velocity,
  isAutoPublishable,
  trendingChannels,
  discoveredFeeds,
} from './core.mjs';

const now = new Date('2026-12-01T10:00:00Z');
const at = (hoursAgo: number) => new Date(now.getTime() - hoursAgo * 3_600_000).toISOString();
const video = (over: Record<string, unknown> = {}) => ({
  id: 'abcdefghijk',
  url: 'https://www.youtube.com/watch?v=abcdefghijk',
  title: 'Ada Fass terrasse Balla Gaye 2',
  publishedAt: at(2),
  views: 10,
  channel: 'Chaîne A',
  category: 'sport',
  mode: 'corrobore',
  ...over,
});
const signal = (title: string, source = 'Média', hoursAgo = 3) => ({ title, url: '', publishedAt: at(hoursAgo), source, kind: 'media' });
const select = (videos: ReturnType<typeof video>[], signals: ReturnType<typeof signal>[] = []) =>
  selectCandidates({ videos, signals, now, lookbackHours: 18, maxVideos: 15, maxPerChannel: 3, maxPerTopic: 4, reservedDirect: 4, minRatio: 3, minViews: 1000 });

describe('lecture des flux', () => {
  it('lit un flux YouTube et ignore les entrées sans identifiant valide', () => {
    const xml = `<feed><entry><yt:videoId>FPz7tMCy8S4</yt:videoId><title>Ada &amp; Fass</title><published>2026-11-30T17:46:04+00:00</published><media:statistics views="2392"/></entry><entry><yt:videoId>x</yt:videoId><title>t</title><published>2026-11-30T17:46:04+00:00</published></entry></feed>`;
    expect(parseYouTubeFeed(xml)).toEqual([
      { id: 'FPz7tMCy8S4', url: 'https://www.youtube.com/watch?v=FPz7tMCy8S4', title: 'Ada & Fass', publishedAt: '2026-11-30T17:46:04.000Z', views: 2392 },
    ]);
  });

  it('lit un flux RSS (CDATA, Google Trends) et écarte les dates invalides', () => {
    const xml = `<item><title><![CDATA[L'arène & Co]]></title><link>https://a/b</link><pubDate>Tue, 01 Dec 2026 09:39:58 +0000</pubDate><ht:approx_traffic>100+</ht:approx_traffic></item><item><title>x</title><pubDate>hier</pubDate></item>`;
    expect(parseRssFeed(xml)).toEqual([
      { title: "L'arène & Co", url: 'https://a/b', publishedAt: '2026-12-01T09:39:58.000Z', traffic: '100+' },
    ]);
  });

  it('renvoie une liste vide pour une page d’erreur', () => {
    expect(parseYouTubeFeed('<html>404</html>')).toEqual([]);
    expect(parseRssFeed('')).toEqual([]);
  });
});

describe('sujets', () => {
  it('retire accents, mots-outils et nombres', () => {
    expect(keywords('Les 314 Lionceaux du Sénégal au Mondial U17')).toEqual(['lionceaux', 'mondial', 'u17']);
  });

  it('demande deux mots communs', () => {
    expect(sharedKeywords('Ada Fass gagne', 'La victoire d’Ada Fass')).toEqual(['ada', 'fass']);
    expect(sharedKeywords('Ada Fass gagne', 'Ada Ndiaye chante')).toEqual([]);
    expect(sharedKeywords('Les dessous des millions de FCFA', 'Les millions de FCFA')).toEqual([]);
  });

  it('charte V2 : écarte l’interdit, garde le sensible pour un curateur, laisse le reste libre', () => {
    expect(charterLevel('Un homme poignardé à Pikine')).toBe('interdit');
    expect(isExcluded('Un homme poignardé à Pikine')).toBe(true);
    expect(charterLevel('L’arrivée de SONKO à la cérémonie')).toBe('sensible');
    expect(isExcluded('L’arrivée de SONKO à la cérémonie')).toBe(false);
    expect(isSensitive('Fuite de documents militaires : l’armée réagit')).toBe(true);
    expect(charterLevel('Magal de Touba 2026')).toBe('libre');
    expect(charterLevel('Massacre de Thiaroye : 82 ans après')).toBe('libre');
    expect(charterLevel('Wally Seck au Grand Théâtre')).toBe('libre');
  });
});

describe('selectCandidates', () => {
  it('écarte une vidéo généraliste non confirmée, garde une chaîne directe', () => {
    expect(select([video()])).toEqual([]);
    expect(select([video({ mode: 'direct' })])).toHaveLength(1);
  });

  it('confirme par un média ou une autre chaîne, jamais par la chaîne elle-même', () => {
    expect(select([video()], [signal('Lutte : Ada Fass bat Balla Gaye 2')])[0].confirmedBy).toEqual(['Média']);
    expect(select([video(), video({ channel: 'Chaîne B' })])).toHaveLength(2);
    expect(select([video(), video({ id: 'bbbbbbbbbbb' })])).toEqual([]);
  });

  it('ignore les vidéos et les signaux trop anciens', () => {
    expect(select([video({ publishedAt: at(30), mode: 'direct' })])).toEqual([]);
    expect(select([video()], [signal('Ada Fass bat Balla Gaye 2', 'Média', 72)])).toEqual([]);
  });

  it('limite par chaîne et classe par nombre de confirmations', () => {
    const many = Array.from({ length: 6 }, (_, i) => video({ id: `aaaaaaaaaa${i}`, mode: 'direct', title: `Clip numero${i}`, views: i }));
    expect(select(many).map((v) => v.views)).toEqual([5, 4, 3]);
    const ranked = select([video({ mode: 'direct', title: 'Clip', views: 999, channel: 'B' }), video()], [signal('Ada Fass bat Balla Gaye')]);
    expect(ranked[0].channel).toBe('Chaîne A');
  });

  it('plafonne un même sujet', () => {
    const many = Array.from({ length: 7 }, (_, i) => video({ id: `aaaaaaaaaa${i}`, channel: `C${i}` }));
    expect(select(many)).toHaveLength(4);
  });

  it('garde des places aux chaînes directes que personne ne confirme', () => {
    const news = Array.from({ length: 20 }, (_, i) => video({ id: `n${i}`, channel: `C${i}`, title: `alpha${i} beta${i}` }));
    const signals = news.map((v) => signal(v.title));
    const direct = Array.from({ length: 6 }, (_, i) => video({ id: `d${i}`, channel: `D${i}`, mode: 'direct', title: `Clip gamma${i}` }));
    const kept = select([...news, ...direct], signals);
    expect(kept).toHaveLength(15);
    expect(kept.filter((v) => v.mode === 'direct')).toHaveLength(4);
    expect(select(news, signals)).toHaveLength(15);
  });

  it('écarte l’interdit et les émissions génériques, garde drames et migration pour un curateur', () => {
    for (const title of ['Midi Show - Mondial U17', 'Dans emmison matinale d sport', 'Un homme poignardé à Bargny', 'Revue de presse du jour']) {
      expect(select([video({ mode: 'direct', title })])).toEqual([]);
    }
    for (const title of ['Un drame à Bargny', 'Immigration clandestine : le débat']) {
      const [kept] = select([video({ mode: 'direct', title })]);
      expect(kept).toBeDefined();
      expect(isAutoPublishable({ ...kept, trending: 1 }, { now, maxAgeDays: 7, maxTrendingRank: 20, minConfirmations: 1 })).toBe(false);
    }
    expect(select([video({ mode: 'direct', title: '4e édition du festival de rap' })])).toHaveLength(1);
  });

  it('passe en religion les grands événements religieux', () => {
    expect(select([video({ mode: 'direct', title: 'Gamou : la ferveur' })])[0].category).toBe('religion');
  });
});

it('confirmedTopics regroupe les sujets portés par deux sources', () => {
  const topics = confirmedTopics({
    videos: [video()],
    signals: [signal('Ada Fass bat Balla Gaye 2'), signal('Un sujet isolé quelconque', 'Autre')],
    now,
    lookbackHours: 18,
  });
  expect(topics).toHaveLength(1);
  expect(topics[0].sources).toEqual(['Chaîne A', 'Média']);
});

describe('signaux des réseaux (X)', () => {
  const tweet = (author: string, title = 'CAF Awards : Pape Gueye dans le onze type') => ({ title, source: 'x', author, publishedAt: at(2) });
  const media = { title: 'CAF Awards : Pape Gueye dans le onze de l’année', source: 'Média', publishedAt: at(2) };
  it('X ne compte qu’à partir de 3 comptes, et pour une seule source', () => {
    const two = confirmedTopics({ videos: [], signals: [media, tweet('a'), tweet('b')], now, lookbackHours: 18 });
    expect(two).toEqual([]);
    const four = confirmedTopics({ videos: [], signals: [media, tweet('a'), tweet('b'), tweet('c'), tweet('d')], now, lookbackHours: 18 });
    expect(four[0].sources).toEqual(['Média', 'x']);
  });
  it('X seul ne confirme jamais un sujet', () => {
    const signals = ['a', 'b', 'c', 'd', 'e'].map((a) => tweet(a));
    expect(confirmedTopics({ videos: [], signals, now, lookbackHours: 18 })).toEqual([]);
  });
  it('lit la réponse de l’app, sans les posts peu repris ; une erreur ne donne rien', () => {
    const response = {
      signals: [
        { source: 'x', author: 'a', title: 'CAF Awards', publishedAt: at(1), engagement: 50 },
        { source: 'x', author: 'b', title: 'CAF Awards', publishedAt: at(1), engagement: 3 },
      ],
    };
    expect(externalSignals(response)).toEqual([{ source: 'x', author: 'a', title: 'CAF Awards', publishedAt: at(1) }]);
    expect(externalSignals({ error: 'timeout' })).toEqual([]);
  });
});

describe('publication automatique', () => {
  const rules = { now, maxAgeDays: 7, maxTrendingRank: 20, minConfirmations: 1 };
  it('demande la publication d’une vidéo confirmée par une autre source', () => {
    const [candidate] = select([video()], [signal('Ada Fass bat Balla Gaye 2')]);
    expect(isAutoPublishable(candidate, rules)).toBe(true);
    expect(toIngestPayload(candidate, rules)).toMatchObject({ autoPublish: true });
  });
  it('laisse en attente une vidéo sans confirmation', () => {
    const [candidate] = select([video({ mode: 'direct', title: 'Nouveau sketch exclusif' })]);
    expect(isAutoPublishable(candidate, rules)).toBe(false);
    expect(toIngestPayload(candidate, rules)).not.toHaveProperty('autoPublish');
  });
  it('ne publie jamais seul un sujet sensible, même confirmé', () => {
    const [candidate] = select([video({ title: 'Le ministre répond à Ada Fass' })], [signal('Ada Fass et le ministre')]);
    expect(candidate.confirmedBy.length).toBeGreaterThan(0);
    expect(isAutoPublishable(candidate, rules)).toBe(false);
    expect(toIngestPayload(candidate, rules).moderationReason).toContain('sujet sensible');
  });
  it('publie le haut des tendances, pas le bas, et jamais au-delà de 7 jours', () => {
    const base = { confirmedBy: [], publishedAt: at(48) };
    expect(isAutoPublishable({ ...base, trending: 3 }, rules)).toBe(true);
    expect(isAutoPublishable({ ...base, trending: 35 }, rules)).toBe(false);
    expect(isAutoPublishable({ ...base, trending: 1, publishedAt: at(24 * 8) }, rules)).toBe(false);
    expect(isAutoPublishable({ confirmedBy: ['Média'], publishedAt: at(24 * 8) }, rules)).toBe(false);
  });
});

it('toIngestPayload ne fixe jamais de statut', () => {
  const [candidate] = select([video()], [signal('Ada Fass bat Balla Gaye 2')]);
  const payload = toIngestPayload(candidate);
  expect(Object.keys(payload).sort()).toEqual(['category', 'moderationReason', 'url']);
  expect(payload.moderationReason).toContain('Média');
});

describe('workflow n8n', () => {
  it('est à jour (sinon : npm run collecte:n8n)', () => {
    expect(readFileSync(OUTPUT, 'utf8')).toBe(serialize(buildWorkflow()));
  });

  it('exécute le nœud « Trier » comme n8n', () => {
    const nodes = buildWorkflow().nodes;
    const code = (name: string) => nodes.find((n) => n.name === name)?.parameters.jsCode as string;
    const discoveredId = `UC${'z'.repeat(22)}`;
    const stored = () => ({ first: () => ({ json: { channels: [{ channelId: discoveredId, name: 'Chaîne en tendance', category: 'musique' }] } }) });
    const feeds = new Function('$', code('Sources'))(stored) as { json: { kind: string; url: string; mode: string } }[];
    expect(feeds.at(-1)?.json).toBeDefined();
    const added = feeds.find((f) => f.json.url.endsWith(discoveredId));
    expect(added?.json.mode).toBe('corrobore');
    // Discovery down (error item): the fixed list alone.
    const fallback = new Function('$', code('Sources'))(() => ({ first: () => ({ json: { error: 'HTTP 500' } }) })) as unknown[];
    expect(fallback).toHaveLength(feeds.length - 1);
    const chart = { items: [{ ...chartItem('trend000002', { channelId: discoveredId }), snippet: { ...chartItem('trend000002', { channelId: discoveredId }).snippet, publishedAt: new Date().toISOString() } }] };
    const [today] = new Function('$', code('Chaînes du jour'))(() => ({ first: () => ({ json: chart }) })) as { json: { channels: { channelId: string }[] } }[];
    expect(today.json.channels.map((c) => c.channelId)).toEqual([discoveredId]);
    const entry = `<entry><yt:videoId>FPz7tMCy8S4</yt:videoId><title>Ada Fass et Balla Gaye</title><published>${new Date().toISOString()}</published></entry>`;
    const item = `<item><title>Ada Fass bat Balla Gaye</title><pubDate>${new Date().toUTCString()}</pubDate></item>`;
    const responses = feeds.map((f, i) => ({
      json: i === 1 ? { error: 'timeout' } : { data: f.json.kind === 'youtube' ? entry : item },
      pairedItem: { item: i },
    }));
    const run = new Function('$', '$input', code('Trier'));
    const nodeData = (pending: number) => (name: string) =>
      name === 'Sources' ? { all: () => feeds } : { first: () => ({ json: { known: [], pending } }) };
    expect(run(nodeData(15), { all: () => responses })).toEqual([]);
    const out = run(nodeData(0), { all: () => responses }) as { json: Record<string, string> }[];
    expect(out.length).toBeGreaterThan(0);
    expect(out[0].json.url).toBe('https://www.youtube.com/watch?v=FPz7tMCy8S4');
    expect(out[0].json.status).toBeUndefined();
    expect(() => run(nodeData(0), { all: () => [] })).toThrow('panne');

    const topicsRun = new Function('$', '$input', code('Sujets confirmés'));
    const external = (signals: unknown) => (name: string) =>
      name === 'Sources' ? { all: () => feeds } : { first: () => ({ json: signals }) };
    const [sent] = topicsRun(external({ error: 'HTTP 500' }), { all: () => responses }) as { json: unknown }[];
    expect(parseTopics(sent.json)?.length).toBeGreaterThan(0);
    // Three X accounts add one source to the subject.
    const tweets = ['a', 'b', 'c'].map((author, i) => ({ source: 'x', author, title: 'Ada Fass bat Balla Gaye encore', publishedAt: new Date().toISOString(), engagement: 50, url: `https://x.com/${author}/status/${i}` }));
    const [withX] = topicsRun(external({ signals: tweets }), { all: () => responses }) as { json: { topics: { sources: string[] }[] } }[];
    expect(withX.json.topics[0].sources).toContain('x');
  });
});

const chartItem = (id: string, over: Record<string, unknown> = {}, views = 1000) => ({
  id,
  snippet: { title: 'Wally B. Seck - Clip officiel', channelTitle: 'Wally B. Seck', categoryId: '10', publishedAt: at(48), defaultAudioLanguage: 'wo', defaultLanguage: 'fr', ...over },
  statistics: { viewCount: String(views) },
});

const noLanguage = { defaultAudioLanguage: undefined, defaultLanguage: undefined };

describe('tendances YouTube Sénégal', () => {
  it('garde le gaming en français ou d’une chaîne sénégalaise', () => {
    const data = {
      items: [
        chartItem('aaaaaaaaaaa', { title: 'GTA 6 FR #2', categoryId: '20', channelTitle: 'Un streamer' }),
        chartItem('bbbbbbbbbbb', { title: 'Tournoi eFootball', categoryId: '20', channelTitle: 'Galsen Gaming', ...noLanguage }),
        chartItem('ccccccccccc', { title: 'Free Fire rush', categoryId: '20', channelTitle: 'Pro Gamer', ...noLanguage }),
      ],
    };
    expect(parseYouTubeTrending(data, { now, maxAgeDays: 14 }).map((v) => v.id)).toEqual(['aaaaaaaaaaa', 'bbbbbbbbbbb']);
  });

  it('garde le rang, la catégorie et écarte jeux, langue étrangère et vieilles vidéos', () => {
    const data = {
      items: [
        chartItem('aaaaaaaaaaa'),
        chartItem('bbbbbbbbbbb', { title: 'GTA 6 #2', categoryId: '24', ...noLanguage }),
        chartItem('ccccccccccc', { categoryId: '20', title: 'Ma partie', ...noLanguage }),
        chartItem('ddddddddddd', { channelTitle: 'ALTOGAMING', categoryId: '22', title: 'Nouveautés', ...noLanguage }),
        chartItem('eeeeeeeeeee', { defaultAudioLanguage: 'hi', defaultLanguage: 'en', title: 'Cartoon' }),
        chartItem('fffffffffff', { defaultAudioLanguage: 'ja', defaultLanguage: 'fr', categoryId: '1', title: 'Série - bande annonce' }),
        chartItem('ggggggggggg', { publishedAt: at(24 * 20) }),
        chartItem('trop-court'),
      ],
    };
    const out = parseYouTubeTrending(data, { now, maxAgeDays: 14 });
    expect(out.map((v) => [v.id, v.trending, v.category])).toEqual([
      ['aaaaaaaaaaa', 1, 'musique'],
      ['fffffffffff', 6, 'culture'],
    ]);
    expect(out[0]).toMatchObject({ mode: 'direct', channel: 'Wally B. Seck', views: 1000, url: 'https://www.youtube.com/watch?v=aaaaaaaaaaa' });
  });

  it('renvoie une liste vide pour une erreur de l’API', () => {
    expect(parseYouTubeTrending({ error: { code: 403 } }, { now, maxAgeDays: 14 })).toEqual([]);
    expect(parseYouTubeTrending(undefined, { now, maxAgeDays: 14 })).toEqual([]);
  });

  const base = { signals: [], now, lookbackHours: 18, maxVideos: 5, maxPerChannel: 2, maxPerTopic: 2, reservedDirect: 1, minRatio: 3, minViews: 1000 };
  const chart = (n: number) =>
    parseYouTubeTrending(
      { items: Array.from({ length: n }, (_, i) => chartItem(`trend${String(i).padStart(6, '0')}`, { title: `Artiste${i} - Morceau${i}`, channelTitle: `Artiste ${i}` })) },
      { now, maxAgeDays: 14 },
    );

  it('propose des vidéos de la tendance même vieilles de deux jours, plafonnées par passage', () => {
    const out = selectCandidates({ ...base, videos: [video({ mode: 'direct', title: 'Lutte Modou Lo' })], trending: chart(6), maxTrending: 2 });
    expect(out.filter((v) => v.trending).map((v) => v.trending)).toEqual([1, 2]);
    expect(out).toHaveLength(3);
    expect(toIngestPayload(out[0]).moderationReason).toContain('n° 1 des tendances YouTube Sénégal');
  });

  it('réserve une place à la tendance face à une actualité très recoupée', () => {
    const news = [1, 2, 3, 4, 5].map((i) =>
      video({ id: `news${String(i).padStart(7, '0')}`, channel: `Chaîne ${i}`, title: `Ada Fass Balla Gaye ${['arene', 'combat', 'lutte', 'victoire', 'revanche'][i - 1]}` }),
    );
    const signals = [{ title: 'Ada Fass bat Balla Gaye', publishedAt: at(1), source: 'Seneweb', kind: 'media' }];
    const args = { ...base, maxPerTopic: 5, signals, videos: news, trending: chart(3) };
    expect(selectCandidates(args).some((v) => v.trending)).toBe(false);
    const out = selectCandidates({ ...args, reservedTrending: 1 });
    expect(out).toHaveLength(5);
    expect(out.filter((v) => v.trending).map((v) => v.trending)).toEqual([1]);
  });

  it('donne son rang à une vidéo déjà lue dans un flux, sans doublon', () => {
    const [t] = chart(1);
    const out = selectCandidates({ ...base, videos: [video({ id: t.id, url: t.url, title: t.title, mode: 'corrobore', channel: 'RAP221', publishedAt: at(1) })], trending: [t] });
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ channel: 'RAP221', trending: 1 });
  });

  it('ne contourne ni la charte ni les vidéos déjà connues', () => {
    const [t] = chart(1);
    const scandal = { ...t, id: 'scandale000', title: 'Sextape au palais' };
    expect(selectCandidates({ ...base, videos: [], trending: [scandal, t], known: [`yt-${t.id}`] })).toEqual([]);
  });
});

it('le nœud Tendances du workflow n’a pas de vraie clé et alimente « Trier »', () => {
  const nodes = buildWorkflow().nodes;
  const node = nodes.find((n) => n.name === 'Tendances YouTube SN');
  const query = (node?.parameters as { queryParameters: { parameters: { name: string; value: string }[] } }).queryParameters.parameters;
  expect(query.find((p) => p.name === 'key')?.value).toBe('VOTRE-CLE-YOUTUBE');
  expect(JSON.stringify(buildWorkflow())).not.toMatch(/AIza[\w-]{20,}/);

  const code = (name: string) => nodes.find((n) => n.name === name)?.parameters.jsCode as string;
  const feeds = new Function('$', code('Sources'))(() => ({ first: () => ({ json: { channels: [] } }) })) as { json: { kind: string } }[];
  const entry = `<entry><yt:videoId>FPz7tMCy8S4</yt:videoId><title>Ada Fass et Balla Gaye</title><published>${new Date().toISOString()}</published></entry>`;
  const responses = feeds.map((f, i) => ({ json: { data: f.json.kind === 'youtube' ? entry : '' }, pairedItem: { item: i } }));
  const chartData = { items: [{ ...chartItem('trend000001'), snippet: { ...chartItem('trend000001').snippet, publishedAt: new Date().toISOString() } }] };
  const nodeData = (name: string) =>
    name === 'Sources'
      ? { all: () => feeds }
      : name === 'Tendances YouTube SN'
        ? { first: () => ({ json: chartData }) }
        : { first: () => ({ json: { known: [], pending: 0 } }) };
  const out = new Function('$', '$input', code('Trier'))(nodeData, { all: () => responses }) as { json: { url: string } }[];
  expect(out.map((o) => o.json.url)).toContain('https://www.youtube.com/watch?v=trend000001');
});

describe('file d’attente', () => {
  it('réduit puis arrête les propositions quand la curation prend du retard', () => {
    const at = (pending: number) => freeSlots({ maxVideos: 5, maxPending: 15, pending });
    expect([0, 10, 12, 15, 40].map(at)).toEqual([5, 5, 3, 0, 0]);
  });

  it('ne propose rien sans place', () => {
    const videos = [video({ mode: 'direct' })];
    expect(selectCandidates({ videos, signals: [], now, lookbackHours: 18, maxVideos: 0, maxPerChannel: 2, maxPerTopic: 2, reservedDirect: 1, minRatio: 3, minViews: 1000 })).toEqual([]);
  });

  it('saute une vidéo déjà connue et prend la suivante', () => {
    const videos = [video({ mode: 'direct', views: 9 }), video({ id: 'bbbbbbbbbbb', mode: 'direct', title: 'Autre clip' })];
    const kept = selectCandidates({ videos, signals: [], now, lookbackHours: 18, maxVideos: 1, maxPerChannel: 2, maxPerTopic: 2, reservedDirect: 1, minRatio: 3, minViews: 1000, known: ['yt-abcdefghijk'] });
    expect(kept.map((v) => v.id)).toEqual(['bbbbbbbbbbb']);
  });
});

describe('velocity', () => {
  const older = (views: number, n = 5) =>
    Array.from({ length: n }, (_, i) => video({ id: `old${i}`, title: `vieux${i} sujet${i}`, publishedAt: at(40 + i), views }));
  const opts = { minRatio: 3, minViews: 1000 };

  it('repère une vidéo qui dépasse nettement sa chaîne', () => {
    expect(velocity([video({ views: 4000 }), ...older(1000)], opts).get('abcdefghijk')).toBe(4);
    expect(velocity([video({ views: 2000 }), ...older(1000)], opts).size).toBe(0);
  });

  it('exige assez d’historique et de vues, et ignore les émissions quotidiennes', () => {
    expect(velocity([video({ views: 4000 }), ...older(1000, 4)], opts).size).toBe(0);
    expect(velocity([video({ views: 900 }), ...older(1)], opts).size).toBe(0);
    expect(velocity([video({ views: 9000, title: 'Le journal télévisé de 20h' }), ...older(1000)], opts).size).toBe(0);
  });

  it('ne compare pas avec une autre chaîne', () => {
    expect(velocity([video({ views: 4000 }), ...older(1000).map((v) => ({ ...v, channel: 'B' }))], opts).size).toBe(0);
  });

  it('fait entrer une vidéo généraliste sans confirmation et l’explique', () => {
    const [kept] = select([video({ views: 4000 }), ...older(1000)]);
    expect(kept.boost).toBe(4);
    expect(toIngestPayload(kept).moderationReason).toContain('4 fois les vues habituelles');
  });

  it('ne contourne pas la charte', () => {
    expect(select([video({ views: 4000, title: 'Cocaïne saisie au port' }), ...older(1000)])).toEqual([]);
  });
});

describe('chaînes découvertes', () => {
  const id = (n: string) => `UC${n.repeat(22)}`;
  const charted = (channelId: string | undefined, channel: string, category = 'musique') => ({ channelId, channel, category });
  it('garde une entrée par chaîne en tendance, sans la liste fixe ni identifiant invalide', () => {
    const out = trendingChannels(
      [charted(id('a'), 'Wally B. Seck'), charted(id('a'), 'Wally B. Seck'), charted(id('b'), 'RTS', 'societe'), charted(undefined, 'Sans id')] as never[],
      [id('b')],
    );
    expect(out).toEqual([{ channelId: id('a'), name: 'Wally B. Seck', category: 'musique' }]);
  });
  it('ne suit une chaîne de gaming que si elle est sénégalaise, jamais une chaîne « - Topic »', () => {
    const out = trendingChannels([
      { channelId: id('f'), channel: 'ALTOGAMING', category: 'culture', gaming: true },
      { channelId: id('g'), channel: 'PRO GALSEN GAMING', category: 'culture', gaming: true },
      { channelId: id('h'), channel: 'Release - Topic', category: 'musique' },
    ] as never[]);
    expect(out.map((c) => c.name)).toEqual(['PRO GALSEN GAMING']);
  });
  it('lit l’identifiant de chaîne dans les tendances', () => {
    const out = parseYouTubeTrending({ items: [chartItem('aaaaaaaaaaa', { channelId: id('c') }), chartItem('bbbbbbbbbbb', { channelId: 'pas-un-id' })] }, { now, maxAgeDays: 14 });
    expect(out.map((v) => v.channelId)).toEqual([id('c'), undefined]);
  });
  it('transforme les chaînes renvoyées par l’app en flux à confirmer', () => {
    const feeds = discoveredFeeds([{ channelId: id('d'), name: 'Nouvelle chaîne', category: 'humour' }, { channelId: id('e'), name: 'Fixe' }, { channelId: 'x', name: 'Invalide' }], [id('e')]);
    expect(feeds).toEqual([
      { kind: 'youtube', name: 'Nouvelle chaîne', category: 'humour', mode: 'corrobore', discovered: true, url: `https://www.youtube.com/feeds/videos.xml?channel_id=${id('d')}` },
    ]);
    expect(discoveredFeeds(undefined)).toEqual([]);
  });
});
