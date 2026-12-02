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
    'afrique dakar equipe match nationale national president presse').split(' '),
);

/** V1 editorial charter: political conflict, crime news and private scandals stay out. */
const EXCLUDED = new Set(
  ('sonko diomaye macky pastef apr fdr assemblee depute deputes ministre ministres gouvernement opposition election ' +
    'elections electoral dissolution decret lfr fmi budget politique politiques parquet tribunal procureur justice ' +
    'meurtre meurtrier assassinat assassine viol violee poignarde tue tuee cadavre meurt deces drogue cocaine crack arrete arrestation ' +
    'interpelle interpellations naufrage migrants pirogue barca barsakh mort morte suicide scandale homosexuel ' +
    'homosexuels sextape revue drame drames immigration emigration clandestin clandestins clandestine clandestines').split(' '),
);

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

export function isExcluded(text) {
  return normalizeText(text).split(' ').some((w) => EXCLUDED.has(w));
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
 * carries the same subject, or if the video takes off on its own channel. One subject cannot take every slot (maxPerTopic), and `reservedDirect`
 * slots are kept for series, music or humour that the news never mentions. Everything is sent as a proposal: a human publishes.
 */
export function selectCandidates({ videos, signals, now, lookbackHours, maxVideos, maxPerChannel, maxPerTopic, reservedDirect, minRatio, minViews, known = /** @type {string[]} */ ([]) }) {
  const boosted = velocity(videos, { minRatio, minViews });
  const recentVideos = videos.filter((v) => isRecent(v.publishedAt, now, lookbackHours) && !isExcluded(v.title));
  const recentSignals = signals.filter((s) => isRecent(s.publishedAt, now, 48) && !isExcluded(s.title));

  const alreadyKnown = new Set(known);
  const weight = (v) => v.confirmedBy.length + (v.boost ? 2 : 0);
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
    .filter((v) => v.mode === 'direct' || v.confirmedBy.length > 0 || v.boost)
    // Taking off on its channel weighs as much as two confirmations.
    .sort((a, b) => weight(b) - weight(a) || b.views - a.views);

  const perChannel = new Map();
  const kept = [];
  const add = (list, limit) => {
    for (const v of list) {
      if (kept.length >= limit) return;
      const count = perChannel.get(v.channel) ?? 0;
      const sameTopic = kept.filter((k) => sharedKeywords(k.title, v.title).length > 0).length;
      if (count >= maxPerChannel || sameTopic >= maxPerTopic) continue;
      perChannel.set(v.channel, count + 1);
      kept.push(v);
    }
  };
  const unconfirmed = ranked.filter((v) => weight(v) === 0);
  add(ranked.filter((v) => weight(v) > 0), maxVideos - Math.min(reservedDirect, unconfirmed.length));
  add(unconfirmed, maxVideos);
  return kept;
}

/** Subjects carried by at least two different sources, for the curators' morning review. */
export function confirmedTopics({ videos, signals, now, lookbackHours, limit = 10 }) {
  const items = [
    ...videos.filter((v) => isRecent(v.publishedAt, now, lookbackHours)).map((v) => ({ title: v.title, source: v.channel })),
    ...signals.filter((s) => isRecent(s.publishedAt, now, 48)).map((s) => ({ title: s.title, source: s.source })),
  ].filter((i) => !isExcluded(i.title));

  const pairs = new Map();
  for (const item of items) {
    const words = keywords(item.title).sort();
    for (let i = 0; i < words.length; i++) {
      for (let j = i + 1; j < words.length; j++) {
        const key = `${words[i]} ${words[j]}`;
        const entry = pairs.get(key) ?? { words: [words[i], words[j]], sources: new Set(), titles: [] };
        entry.sources.add(item.source);
        entry.titles.push(item.title);
        pairs.set(key, entry);
      }
    }
  }

  const topics = [];
  const ranked = [...pairs.values()]
    .filter((p) => p.sources.size >= 2)
    .sort((a, b) => b.sources.size - a.sources.size || b.titles.length - a.titles.length);
  for (const p of ranked) {
    // A pair sharing a title with a stronger subject is the same subject worded differently.
    if (topics.some((t) => t.titles.some((title) => p.titles.includes(title)))) continue;
    topics.push({ words: p.words, sources: [...p.sources], titles: [...new Set(p.titles)] });
    if (topics.length >= limit) break;
  }
  return topics;
}

/**
 * Body for POST /api/ingest/video. `status` is left out on purpose: a new video is created as
 * "pending" and a video a curator already handled keeps its status.
 */
export function toIngestPayload(candidate) {
  const parts = [`Collecte auto (${candidate.channel})`];
  if (candidate.boost) parts.push(`${candidate.boost} fois les vues habituelles de la chaîne`);
  if (candidate.confirmedBy.length > 0) {
    parts.push(`sujet « ${candidate.topic.join(' ')} » aussi chez ${candidate.confirmedBy.slice(0, 4).join(', ')}`);
  }
  const reason = parts.join(' ; ');
  return { url: candidate.url, category: candidate.category, moderationReason: reason.slice(0, 300) };
}
