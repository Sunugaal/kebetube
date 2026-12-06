/**
 * Automatic collection (phase 3): pure functions, no network and no dependency.
 *
 * Shared by the CLI (collect.ts) and by the n8n Code node: build-n8n.mjs copies this file into
 * the workflow with the `export` keywords removed. So: no import here, plain JavaScript only.
 */

const STOPWORDS = new Set(
  ('les des aux ces mes tes nos vos est son mon ton lui ils ont ses ans jour jours face bien feu apres choc dessous defi ' +
    'arrive arrives arrivee derniers derniere premier premiere premiers premieres 1er million millions milliard milliards ' +
    'fcfa cfa franc francs anniversaire ndiaye diop fall gueye faye sow commemoration grand grande ' +
    'alors apres aussi avant avec avoir cette ceux chez comme comment contre dans depuis deux direct donc dont elle ' +
    'elles encore entre episode etait etre fait faire fois hier ici info jour journal leur leurs live mais meme moins ' +
    'mardi lundi mercredi jeudi vendredi samedi dimanche janvier fevrier mars avril juin juillet aout septembre ' +
    'octobre novembre decembre nous nouveau nouvelle officiel officielle ont par pas plus pour pourquoi quand que quel ' +
    'quelle qui quoi revue saison sans selon senegal senegalais senegalaise senegalaises serie ses sont sous suivez sur ' +
    'the titres tous tout toute tres trois une video vient voici vostfr vous votre vs xibaar ' +
    'afrique dakar equipe match nationale national president presse ' +
    'bande annonce clip audio official video lyrics feat prod').split(' '),
);

/**
 * Editorial charter V2 "neutral news" (docs/proposition-charte-actualite.md, adopted 2026-12-03).
 * Forbidden: never published, the subject is dropped (crime on private people, intimate content,
 * outing, drugs, press reviews). Sensitive: kept, but a curator validates before anything is
 * published (politics, institutions, justice, army, public economy, migration, collective dramas).
 * Everything else is free, religious events included (owner decision, 2026-12-06).
 */
const FORBIDDEN = new Set(
  ('meurtre meurtrier assassinat assassine viol violee poignarde tue tuee cadavre suicide sextape ' +
    'homosexuel homosexuels drogue cocaine crack revue').split(' '),
);
const SENSITIVE = new Set(
  ('sonko diomaye macky pastef apr fdr assemblee depute deputes ministre ministres gouvernement opposition election ' +
    'elections electoral dissolution decret lfr fmi budget politique politiques parquet tribunal procureur justice ' +
    'arrete arrestation interpelle interpellations plainte proces condamne prison enquete enquetes ' +
    'armee armees militaire militaires guerre attentat ' +
    'naufrage migrants pirogue barca barsakh immigration emigration clandestin clandestins clandestine clandestines ' +
    'mort morte meurt deces drame drames accident accidents victime victimes blesse blesses incendie ' +
    'scandale rumeur rumeurs dementi').split(' '),
);
/** Religious events: category "religion" (not a charter level). */
const RELIGION = new Set('gamou magal ziarra tabaski korite tamkharit ramadan serigne khalif mosquee touba tivaouane'.split(' '));

/** Lower case, no accents, words only. */
export function normalizeText(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Significant words of a title (u17 and can survive; stopwords and plain numbers do not). */
export function keywords(text) {
  const words = normalizeText(text)
    .split(' ')
    .filter((w) => (w.length >= 3 || /^\d[a-z]$/.test(w)) && !/^\d+$/.test(w) && !STOPWORDS.has(w));
  return [...new Set(words)];
}

/** "interdit", "sensible" or "libre" (charter V2). Religious events are free since 2026-12-06. */
export function charterLevel(text) {
  const words = normalizeText(text).split(' ');
  if (words.some((w) => FORBIDDEN.has(w))) return 'interdit';
  if (words.some((w) => SENSITIVE.has(w))) return 'sensible';
  return 'libre';
}

/** Dropped by the collection: forbidden by the charter. */
export function isExcluded(text) {
  return charterLevel(text) === 'interdit';
}

/** Kept, but never published without a curator. */
export function isSensitive(text) {
  return charterLevel(text) === 'sensible';
}

function decode(value) {
  const codePoint = (n) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '');
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => codePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => codePoint(Number(d)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}

function tag(block, name) {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1]) : '';
}

function isoDate(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** YouTube channel feed (Atom). */
export function parseYouTubeFeed(xml) {
  return [...String(xml).matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
    .map(([, e]) => {
      const id = tag(e, 'yt:videoId');
      return {
        id,
        url: `https://www.youtube.com/watch?v=${id}`,
        title: tag(e, 'title'),
        publishedAt: isoDate(tag(e, 'published')),
        views: Number(e.match(/<media:statistics views="(\d+)"/)?.[1] ?? 0),
      };
    })
    .filter((v) => /^[A-Za-z0-9_-]{11}$/.test(v.id) && v.title && v.publishedAt);
}

/** RSS 2.0: Senegalese media and Google Trends. */
export function parseRssFeed(xml) {
  return [...String(xml).matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/g)]
    .map(([, item]) => ({
      title: tag(item, 'title'),
      url: tag(item, 'link'),
      publishedAt: isoDate(tag(item, 'pubDate')),
      traffic: tag(item, 'ht:approx_traffic') || undefined,
    }))
    .filter((i) => i.title && i.publishedAt);
}

/** YouTube categories (videoCategories, region SN) mapped to Kebetube categories. Anything else: culture. */
const TRENDING_CATEGORY = { 10: 'musique', 17: 'sport', 23: 'humour' };
/** Games streamed from abroad fill the SN chart: gaming is kept only in French or from a Senegalese channel. */
const GAMING = /gaming|gamer|efoot|\b(gta|minecraft|roblox|fortnite|free fire|pubg|fc 2\d|fifa 2\d|simulation)\b/;
const SENEGALESE_CHANNEL = /senegal|\b221\b|dakar|galsen|wolof|\bsn\b/;
const CHANNEL_ID = /^UC[\w-]{22}$/;
const FOREIGN_AUDIO = /^(en|es|pt|hi|ar|de|it|ja|ko|zh|ru|tr|id)\b/;

/**
 * "Tendances" chart of YouTube Senegal (videos.list, chart=mostPopular, regionCode=SN): 1 quota
 * unit per call. The chart mixes Senegalese clips and series with foreign games and cartoons, so:
 * no gaming (category 20 or words) unless it is in French or from a Senegalese channel, no clip whose audio and metadata are both in a foreign
 * language, nothing older than `maxAgeDays`. Returns videos ranked like the chart (trending: 1 = top).
 */
export function parseYouTubeTrending(data, { now, maxAgeDays }) {
  const items = data && Array.isArray(data.items) ? data.items : [];
  const videos = [];
  items.forEach((item, index) => {
    const s = item.snippet ?? {};
    const id = String(item.id ?? '');
    const title = String(s.title ?? '').trim();
    const channel = String(s.channelTitle ?? '').trim();
    const publishedAt = isoDate(s.publishedAt);
    const foreign = FOREIGN_AUDIO.test(String(s.defaultAudioLanguage ?? '')) && !/^fr/.test(String(s.defaultLanguage ?? ''));
    if (!/^[\w-]{11}$/.test(id) || !title || !publishedAt || foreign) return;
    const gaming = Number(s.categoryId) === 20 || GAMING.test(normalizeText(`${title} ${channel}`));
    const french = /^fr/.test(String(s.defaultAudioLanguage ?? '')) || /^fr/.test(String(s.defaultLanguage ?? ''));
    if (gaming && !french && !SENEGALESE_CHANNEL.test(normalizeText(channel))) return;
    if (!isRecent(publishedAt, now, maxAgeDays * 24)) return;
    videos.push({
      id,
      title,
      url: `https://www.youtube.com/watch?v=${id}`,
      publishedAt,
      views: Number(item.statistics?.viewCount ?? 0),
      channel,
      channelId: CHANNEL_ID.test(String(s.channelId ?? '')) ? String(s.channelId) : undefined,
      category: TRENDING_CATEGORY[Number(s.categoryId)] ?? 'culture',
      mode: 'direct',
      trending: index + 1,
      ...(gaming ? { gaming: true } : {}),
    });
  });
  return videos;
}

/**
 * Channels of the chart videos kept by parseYouTubeTrending (so no foreign gaming or foreign-language
 * clip), minus the fixed list: stored by the app, they are followed while they keep charting. A gaming
 * video may chart, but only a Senegalese gaming channel is followed for good; YouTube's generated
 * "- Topic" channels are left out.
 */
export function trendingChannels(trending, fixedIds = /** @type {string[]} */ ([])) {
  const fixed = new Set(fixedIds);
  const seen = new Map();
  for (const v of trending) {
    if (!v.channelId || fixed.has(v.channelId) || seen.has(v.channelId) || !v.channel) continue;
    if (/ - topic$/i.test(v.channel) || (v.gaming && !SENEGALESE_CHANNEL.test(normalizeText(v.channel)))) continue;
    seen.set(v.channelId, { channelId: v.channelId, name: v.channel.slice(0, 100), category: v.category });
  }
  return [...seen.values()];
}

/** RSS feeds of the discovered channels the app returned, minus the fixed list: they need corroboration. */
export function discoveredFeeds(channels, fixedIds = /** @type {string[]} */ ([])) {
  const fixed = new Set(fixedIds);
  return (Array.isArray(channels) ? channels : [])
    .filter((c) => c && CHANNEL_ID.test(String(c.channelId)) && !fixed.has(c.channelId) && c.name)
    .map((c) => ({
      kind: 'youtube',
      name: String(c.name),
      category: c.category,
      mode: 'corrobore',
      discovered: true,
      url: `https://www.youtube.com/feeds/videos.xml?channel_id=${c.channelId}`,
    }));
}

export function isRecent(publishedAt, now, hours) {
  const age = now.getTime() - new Date(publishedAt).getTime();
  return age >= -3_600_000 && age <= hours * 3_600_000;
}

/** Two titles are about the same subject when they share at least two significant words. */
export function sharedKeywords(a, b) {
  const other = new Set(keywords(b));
  const shared = keywords(a).filter((w) => other.has(w));
  return shared.length >= 2 ? shared : [];
}

/** Daily shows beat the channel's usual views every day: that is a habit, not a trend. */
const ROUTINE = /\b(journal televise|jt|xibaar|matinale|kenkelibaa|edition)\b/;
/** Whole programmes: the title says the show, not the subject. */
const GENERIC_SHOW = /\b(matinale|midi show|journal televise|jt|xibaar|kenkelibaa)\b/;
const MIN_BASELINE = 5;

/**
 * How many times a video beats its channel: its views over the median views of the older videos of
 * the same feed. Older videos had more time to be seen, so a fresh one above them is taking off.
 * Uses the views already in the RSS feed (no key, no quota). Returns Map(video id → ratio).
 */
export function velocity(videos, { minRatio, minViews }) {
  const byChannel = new Map();
  for (const v of videos) byChannel.set(v.channel, [...(byChannel.get(v.channel) ?? []), v]);

  const boosted = new Map();
  for (const list of byChannel.values()) {
    for (const v of list) {
      const older = list
        .filter((o) => o.publishedAt < v.publishedAt)
        .map((o) => o.views)
        .sort((a, b) => a - b);
      if (older.length < MIN_BASELINE || v.views < minViews || ROUTINE.test(normalizeText(v.title))) continue;
      const ratio = v.views / Math.max(older[Math.floor(older.length / 2)], 1);
      if (ratio >= minRatio) boosted.set(v.id, Math.round(ratio * 10) / 10);
    }
  }
  return boosted;
}

/**
 * Slots left for this run: never more than `maxVideos`, and fewer when curators are late, so the
 * queue cannot grow past `maxPending`. At zero the collection only records subjects.
 */
export function freeSlots({ maxVideos, maxPending, pending }) {
  return Math.max(0, Math.min(maxVideos, maxPending - pending));
}

/**
 * Pick the videos worth a curator's time.
 *
 * videos:  [{ ...parseYouTubeFeed item, channel, category, mode }]
 * signals: [{ ...parseRssFeed item, source, kind: 'media' | 'google-trends' }]
 *
 * mode "direct" (series, music, sport channels): kept as is, corroboration only raises the rank.
 * mode "corrobore" (general news channels): kept only if a media, Google Trends or another channel
 * carries the same subject, if the video takes off on its own channel, or if it is in the YouTube SN chart. One subject cannot take every slot (maxPerTopic), `reservedDirect`
 * slots are kept for series, music or humour that the news never mentions, and `reservedTrending` for the YouTube SN chart. The strongest are published directly (isAutoPublishable), the rest waits for a curator.
 */
export function selectCandidates({ videos, signals, now, lookbackHours, maxVideos, maxPerChannel, maxPerTopic, reservedDirect, minRatio, minViews, known = /** @type {string[]} */ ([]), trending = /** @type {any[]} */ ([]), maxTrending = 2, reservedTrending = 0 }) {
  const boosted = velocity(videos, { minRatio, minViews });
  // A chart video already read in a channel feed keeps its channel and gets its rank.
  const rank = new Map(trending.map((t) => [t.id, t.trending]));
  const fromFeeds = new Set(videos.map((v) => v.id));
  const pool = [
    ...videos.map((v) => (rank.has(v.id) ? { ...v, trending: rank.get(v.id) } : v)),
    ...trending.filter((t) => !fromFeeds.has(t.id)),
  ];
  // Chart videos may be a few days old (parseYouTubeTrending already caps their age).
  const recentVideos = pool.filter((v) => (v.trending || isRecent(v.publishedAt, now, lookbackHours)) && !isExcluded(v.title));
  const recentSignals = signals.filter((s) => isRecent(s.publishedAt, now, 48) && !isExcluded(s.title));

  const alreadyKnown = new Set(known);
  // Taking off on its channel or in the SN chart weighs as much as two confirmations.
  const weight = (v) => v.confirmedBy.length + (v.boost ? 2 : 0) + (v.trending ? 2 : 0);
  const ranked = recentVideos
    .map((video) => {
      const sources = new Map();
      const note = (name, shared) => {
        if (shared.length > 0 && !sources.has(name)) sources.set(name, shared);
      };
      for (const s of recentSignals) note(s.source, sharedKeywords(video.title, s.title));
      for (const v of recentVideos) {
        if (v.channel !== video.channel) note(v.channel, sharedKeywords(video.title, v.title));
      }
      const words = normalizeText(video.title).split(' ');
      return {
        ...video,
        category: words.some((w) => RELIGION.has(w)) ? 'religion' : video.category,
        confirmedBy: [...sources.keys()],
        boost: boosted.get(video.id) ?? null,
        topic: [...new Set([...sources.values()].flat())].slice(0, 4),
      };
    })
    .filter((v) => !alreadyKnown.has(`yt-${v.id}`) && !GENERIC_SHOW.test(normalizeText(v.title)))
    .filter((v) => v.mode === 'direct' || v.confirmedBy.length > 0 || v.boost || v.trending)
    .sort((a, b) => weight(b) - weight(a) || b.views - a.views);

  const perChannel = new Map();
  const kept = [];
  const add = (list, limit) => {
    for (const v of list) {
      if (kept.length >= limit) return;
      if (kept.includes(v)) continue;
      const count = perChannel.get(v.channel) ?? 0;
      const sameTopic = kept.filter((k) => sharedKeywords(k.title, v.title).length > 0).length;
      // The chart is full of clips: it must not take every slot of a run.
      const charted = v.trending && kept.filter((k) => k.trending).length >= maxTrending;
      if (count >= maxPerChannel || sameTopic >= maxPerTopic || charted) continue;
      perChannel.set(v.channel, count + 1);
      kept.push(v);
    }
  };
  const unconfirmed = ranked.filter((v) => weight(v) === 0);
  const charted = ranked.filter((v) => v.trending);
  const confirmed = ranked.filter((v) => weight(v) > 0);
  const directSlots = Math.min(reservedDirect, unconfirmed.length);
  const chartSlots = Math.min(reservedTrending, charted.length);
  add(confirmed, maxVideos - directSlots - chartSlots);
  add(charted, Math.min(kept.length + chartSlots, maxVideos));
  add(confirmed, maxVideos - directSlots);
  add(unconfirmed, maxVideos);
  return kept;
}

/** A social source (X…) counts for a subject only when this many different accounts carry it. */
export const SOCIAL_MIN_AUTHORS = 3;
/** Likes, reposts or replies a post needs to count at all. */
export const SOCIAL_MIN_ENGAGEMENT = 20;

/**
 * Signals of pluggable inputs (GET /api/ingest/signals) as collection signals. An answer in error
 * (node failed, app down) gives none: the collection goes on without them.
 */
export function externalSignals(response) {
  const list = response && Array.isArray(response.signals) ? response.signals : [];
  return list
    .filter((s) => s && typeof s.title === 'string' && typeof s.source === 'string' && typeof s.author === 'string')
    .filter((s) => Number(s.engagement) >= SOCIAL_MIN_ENGAGEMENT)
    .map((s) => ({ title: s.title, source: s.source, author: s.author, publishedAt: s.publishedAt }));
}

/**
 * Subjects carried by at least two different sources, for the curators' morning review. Forbidden
 * titles are dropped; sensitive ones are kept (the app sends their trend to a curator). A social
 * signal (with an `author`) counts once per source, and only when SOCIAL_MIN_AUTHORS accounts carry
 * the subject: a pushed hashtag cannot confirm a subject alone (docs/prd-collecte-x.md).
 */
export function confirmedTopics({ videos, signals, now, lookbackHours, limit = 10 }) {
  const items = [
    ...videos.filter((v) => isRecent(v.publishedAt, now, lookbackHours)).map((v) => ({ title: v.title, source: v.channel })),
    ...signals
      .filter((s) => isRecent(s.publishedAt, now, 48))
      .map((s) => ({ title: s.title, source: s.source, author: s.author })),
  ].filter((i) => !isExcluded(i.title));

  const pairs = new Map();
  for (const item of items) {
    const words = keywords(item.title).sort();
    for (let i = 0; i < words.length; i++) {
      for (let j = i + 1; j < words.length; j++) {
        const key = `${words[i]} ${words[j]}`;
        const entry = pairs.get(key) ?? { words: [words[i], words[j]], sources: new Set(), titles: [], social: new Map() };
        if (item.author) {
          const posts = entry.social.get(item.source) ?? { authors: new Set(), titles: [] };
          posts.authors.add(item.author);
          posts.titles.push(item.title);
          entry.social.set(item.source, posts);
        } else {
          entry.sources.add(item.source);
          entry.titles.push(item.title);
        }
        pairs.set(key, entry);
      }
    }
  }
  for (const entry of pairs.values()) {
    for (const [source, posts] of entry.social) {
      if (posts.authors.size < SOCIAL_MIN_AUTHORS) continue;
      entry.sources.add(source);
      entry.titles.push(...posts.titles);
    }
  }

  const topics = [];
  const ranked = [...pairs.values()]
    .filter((p) => p.sources.size >= 2)
    .sort((a, b) => b.sources.size - a.sources.size || b.titles.length - a.titles.length);
  for (const p of ranked) {
    // A pair sharing a title with a stronger subject is the same subject worded differently.
    if (topics.some((t) => t.titles.some((title) => p.titles.includes(title)))) continue;
    topics.push({ words: p.words, sources: [...p.sources], titles: [...new Set(p.titles)].slice(0, 30) });
    if (topics.length >= limit) break;
  }
  return topics;
}

/**
 * Published without a curator (decided 2026-12-03): confirmed by at least `minConfirmations` other
 * sources, or in the top `maxTrendingRank` of the YouTube SN chart, and at most `maxAgeDays` old.
 * Foreign-language clips never get here (parseYouTubeTrending). A sensitive subject (charter V2) never
 * qualifies. Anything else waits for a curator.
 */
export function isAutoPublishable(candidate, { now, maxAgeDays, maxTrendingRank, minConfirmations }) {
  if (isSensitive(candidate.title)) return false; // charter V2: a curator validates sensitive subjects
  if (!isRecent(candidate.publishedAt, now, maxAgeDays * 24)) return false;
  const charted = Boolean(candidate.trending) && candidate.trending <= maxTrendingRank;
  return charted || candidate.confirmedBy.length >= minConfirmations;
}

/**
 * Body for POST /api/ingest/video. `status` is left out on purpose: a new video is created as
 * "pending" and a video a curator already handled keeps its status. `autoPublish` only asks: the
 * server publishes within its daily cap, and only a new or still pending video.
 */
export function toIngestPayload(candidate, autoPublish = /** @type {any} */ (null)) {
  const parts = [`Collecte auto (${candidate.channel})`];
  if (candidate.boost) parts.push(`${candidate.boost} fois les vues habituelles de la chaîne`);
  if (candidate.trending) parts.push(`n° ${candidate.trending} des tendances YouTube Sénégal`);
  if (candidate.confirmedBy.length > 0) {
    parts.push(`sujet « ${candidate.topic.join(' ')} » aussi chez ${candidate.confirmedBy.slice(0, 4).join(', ')}`);
  }
  if (isSensitive(candidate.title)) parts.push('sujet sensible : validation par un curateur');
  const reason = parts.join(' ; ');
  const payload = { url: candidate.url, category: candidate.category, moderationReason: reason.slice(0, 300) };
  return autoPublish && isAutoPublishable(candidate, autoPublish) ? { ...payload, autoPublish: true } : payload;
}
