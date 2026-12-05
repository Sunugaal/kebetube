/**
 * Automatic trends (PRD docs/prd-tendances-auto.md): lifecycle, draft validation, fact check.
 * Pure, so it is tested without a database or a model.
 */
import { charterLevel, keywords, normalizeText } from '../../scripts/collecte/core.mjs';
import type { Category, Trend, TrendStatus } from '@/types';

const HOUR = 3600 * 1000;
/** A trend younger than this is rising. */
export const RISING_HOURS = 48;
/** No new source for this long: the trend has faded. */
export const FADED_DAYS = 3;
/** No new source for this long: off the home page and the trends list (its page stays). */
export const LISTED_DAYS = 10;
/** Never show fewer trends than this, even old ones. */
export const MIN_LISTED = 3;
/** A confirmed subject needs this many sources to become a trend without a curator. */
export const TREND_MIN_SOURCES = 5;
/** Subjects older than this are not drafted any more. */
export const CANDIDATE_HOURS = 48;
/** Trends created without a curator per UTC day. */
export const AUTO_TREND_DAILY_CAP = 3;
/** Sensitive drafts (charter V2) per UTC day, each waiting for a curator. */
export const SENSITIVE_DRAFT_DAILY_CAP = 2;

/** Status from the dates alone: rising while young, peak while sources keep coming, then faded. */
export function trendStatusFor(startedAt: string, lastSignalAt: string, now: number): TrendStatus {
  if (now - Date.parse(lastSignalAt) > FADED_DAYS * 24 * HOUR) return 'retombee';
  if (now - Date.parse(startedAt) < RISING_HOURS * HOUR) return 'montante';
  return 'au-pic';
}

/** Trends with a source in the last LISTED_DAYS, topped up with the most recent others up to MIN_LISTED. */
export function listedTrends<T extends Pick<Trend, 'updatedAt' | 'lastSignalAt'>>(trends: T[], now: number): T[] {
  const signal = (t: T) => t.lastSignalAt ?? t.updatedAt;
  const recent = trends.filter((t) => now - Date.parse(signal(t)) <= LISTED_DAYS * 24 * HOUR);
  if (recent.length >= MIN_LISTED) return recent;
  const older = trends
    .filter((t) => !recent.includes(t))
    .sort((a, b) => signal(b).localeCompare(signal(a)))
    .slice(0, MIN_LISTED - recent.length);
  return [...recent, ...older];
}

/** URL slug: lower case, no accents, 60 characters at most. */
export function trendSlug(title: string): string {
  return normalizeText(title).replace(/\s+/g, '-').slice(0, 60).replace(/-+$/, '');
}

export interface TrendDraft {
  topicId: number;
  title: string;
  summary: string;
  context: string[];
  hashtags: string[];
  category: Category;
  /** Which model wrote it, e.g. "ollama:qwen3.5:4b". */
  generatedBy: string;
}

const CATEGORIES: Category[] = ['musique', 'humour', 'culture', 'societe', 'sport', 'religion'];

/** Words that judge: refused in a sensitive draft, which must stay neutral (charter V2). */
const JUDGING = new Set(
  ('scandaleux scandaleuse honteux honteuse honte humilie humiliee humiliation coupable coupables criminel criminelle ' +
    'traitre traitres mensonge mensonges menteur escroc escroquerie corrompu corrompus voleur voleurs incompetent ' +
    'catastrophique inadmissible inacceptable mascarade').split(' '),
);

function text(value: unknown, min: number, max: number): string | null {
  if (typeof value !== 'string') return null;
  const v = value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return v.length >= min && v.length <= max && !/https?:|www\./i.test(v) ? v : null;
}

/** The draft, or why it is refused. Hashtags are normalized ("#Ada Fass" → "#adafass"). */
export function parseTrendDraft(body: unknown): TrendDraft | string {
  const raw = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const topicId = Number(raw.topicId);
  if (!Number.isInteger(topicId) || topicId < 1) return 'topicId invalide';
  const title = text(raw.title, 6, 80);
  if (!title) return 'titre invalide (6 à 80 caractères)';
  const summary = text(raw.summary, 30, 220);
  if (!summary) return 'résumé invalide (30 à 220 caractères)';
  const context = Array.isArray(raw.context) ? raw.context.map((c) => text(c, 15, 220)) : [];
  if (context.length < 2 || context.length > 3 || context.some((c) => !c)) return 'contexte invalide (2 ou 3 phrases)';
  const hashtags = Array.isArray(raw.hashtags)
    ? [...new Set(raw.hashtags.map((h) => (typeof h === 'string' ? normalizeText(h).replace(/ /g, '') : '')))]
        .filter((h) => h.length >= 3 && h.length <= 30)
        .slice(0, 4)
        .map((h) => `#${h}`)
    : [];
  if (hashtags.length < 2) return 'il faut 2 hashtags au moins';
  if (!CATEGORIES.includes(raw.category as Category)) return 'catégorie invalide';
  const generatedBy = text(raw.generatedBy, 3, 80);
  if (!generatedBy) return 'generatedBy invalide';
  return { topicId, title, summary, context: context as string[], hashtags, category: raw.category as Category, generatedBy };
}

function draftText(d: Pick<TrendDraft, 'title' | 'summary' | 'context'>): string {
  return [d.title, d.summary, ...d.context].join(' ');
}

/** Charter V2 level of a draft and its sources: "interdit", "sensible" or "libre". */
export function draftCharterLevel(d: Pick<TrendDraft, 'title' | 'summary' | 'context'>, titles: string[]): 'interdit' | 'sensible' | 'libre' {
  const levels = [draftText(d), ...titles].map((t) => charterLevel(t));
  if (levels.includes('interdit')) return 'interdit';
  return levels.includes('sensible') ? 'sensible' : 'libre';
}

/**
 * Candidates for a run, tagged sensitive or not, forbidden ones dropped. The best "libre" subject
 * comes first: news (sensitive, many sources) must not take every slot from music or humour.
 */
export function orderCandidates<T extends { titles: string[] }>(topics: T[], limit = 5): (T & { sensitive: boolean })[] {
  const tagged = topics
    .map((t) => ({ t, level: draftCharterLevel({ title: '', summary: '', context: [] }, t.titles) }))
    .filter((x) => x.level !== 'interdit')
    .map((x) => ({ ...x.t, sensitive: x.level === 'sensible' }));
  const firstFree = tagged.find((t) => !t.sensitive);
  const ordered = firstFree ? [firstFree, ...tagged.filter((t) => t !== firstFree)] : tagged;
  return ordered.slice(0, limit);
}

/** Words of the draft that judge instead of describing (refused in a sensitive draft). */
export function judgingWords(d: Pick<TrendDraft, 'title' | 'summary' | 'context'>): string[] {
  return [...new Set(normalizeText(draftText(d)).split(' ').filter((w) => JUDGING.has(w)))];
}

/**
 * Names and figures of the draft that no source title contains: a small model invents scores and
 * places. Names are capitalized words not at the start of a sentence; figures are any number.
 */
export function ungroundedFacts(d: Pick<TrendDraft, 'title' | 'summary' | 'context'>, titles: string[]): string[] {
  const source = ` ${normalizeText(titles.join(' '))} `;
  const facts = new Set<string>();
  for (const sentence of [d.title, d.summary, ...d.context]) {
    const tokens = sentence.split(/\s+/);
    tokens.forEach((token, i) => {
      const word = token.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
      if (!word) return;
      const isNumber = /\d/.test(word);
      const isName = i > 0 && /^\p{Lu}/u.test(word) && !/[.!?:]$/.test(tokens[i - 1]);
      if (isNumber || isName) facts.add(word);
    });
  }
  return [...facts].filter((f) => {
    const n = normalizeText(f);
    // "Lions" is found in "lions", "Sénégal" in "senegal"; "2-1" must be written as such.
    return n && !source.includes(` ${n} `) && !source.includes(` ${n}s `) && !(n.endsWith('s') && source.includes(` ${n.slice(0, -1)} `));
  });
}

// Roles checked next to a name. "Premier", "ancien"… are part of the role: "ministre" is not "Premier ministre".
const ROLES = new Set([
  'president', 'presidente', 'ministre', 'depute', 'deputee', 'maire', 'procureur', 'procureure', 'juge',
  'general', 'ambassadeur', 'ambassadrice', 'gouverneur', 'gouverneure', 'prefet', 'prefete', 'khalife',
  'imam', 'selectionneur', 'entraineur', 'capitaine', 'directeur', 'directrice', 'porte-parole',
]);
const ROLE_PREFIXES = new Set(['premier', 'premiere', 'vice', 'ex', 'ancien', 'ancienne', 'futur', 'future']);
const PARTICLES = new Set(['de', 'du', 'des', 'd', 'la', 'le', 'les', 'l', 'et', 'au', 'aux']);

interface Token {
  raw: string;
  word: string;
  cap: boolean;
  /** Punctuation right after the token: it ends a name or a role. */
  pause: boolean;
  comma: boolean;
}

function tokenize(text: string): Token[] {
  return text
    .replace(/[’'`]/g, ' ')
    .split(/\s+/)
    .map((raw) => {
      const core = raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
      return { raw: core, word: normalizeText(core).replace(/ /g, '-'), cap: /^\p{Lu}/u.test(core), pause: /[,;:.!?»)]$/.test(raw), comma: /,$/.test(raw) };
    })
    .filter((t) => t.word);
}

const isName = (t: Token | undefined) => !!t && t.cap && !ROLES.has(t.word) && !ROLE_PREFIXES.has(t.word) && !PARTICLES.has(t.word);

/**
 * Roles given to a named person: "le Premier ministre Al Aminou Lô", "Ousmane Sonko, président de
 * l'Assemblée nationale". The role keeps its prefix ("Premier", "ancien") and its "de …" complement,
 * but not a lone adjective ("sélectionneur national").
 */
export function namedRoles(text: string): { role: string; name: string[]; label: string }[] {
  const t = tokenize(text);
  const found: { role: string; name: string[]; label: string }[] = [];
  t.forEach((tok, i) => {
    if (!ROLES.has(tok.word)) return;
    let start = i;
    while (start > 0 && ROLE_PREFIXES.has(t[start - 1].word)) start -= 1;
    const role = t.slice(start, i + 1).map((x) => x.word);
    let j = i + 1;
    // A lone adjective ("national", "général") is skipped, on both sides of the comparison.
    if (t[j] && !t[j].cap && !PARTICLES.has(t[j].word) && !tok.pause) j += 1;
    // "de l'Assemblée nationale", "des Forces armées", "de la Santé et de l'Action sociale".
    if (t[j] && ['de', 'du', 'des', 'd'].includes(t[j].word) && !t[j - 1].pause) {
      let afterParticle = false;
      let lower = 0;
      while (t[j]) {
        const w = t[j];
        if (PARTICLES.has(w.word)) afterParticle = true;
        else if (w.cap && afterParticle) afterParticle = false;
        else if (!w.cap && lower < 1 && !afterParticle) lower += 1;
        else break;
        role.push(w.word);
        j += 1;
        if (w.pause) break;
      }
    }
    const label = (names: Token[]) => [...t.slice(start, j), ...names].map((x) => x.raw).join(' ');
    // Name after the role.
    const after: Token[] = [];
    while (isName(t[j + after.length])) {
      after.push(t[j + after.length]);
      if (after[after.length - 1].pause) break;
    }
    if (after.length > 0) found.push({ role: role.join(' '), name: after.map((x) => x.word), label: label(after) });
    // Name before the role, separated by a comma: "Ousmane Sonko, président de …".
    const before: Token[] = [];
    if (start > 0 && t[start - 1].comma) {
      let k = start - 1;
      while (k >= 0 && isName(t[k]) && (k === start - 1 || !t[k].pause)) before.unshift(t[k--]);
    }
    if (before.length > 0 && after.length === 0) {
      found.push({ role: role.join(' '), name: before.map((x) => x.word), label: [...before, ...t.slice(start, j)].map((x) => x.raw).join(' ') });
    }
  });
  return found;
}

/**
 * Roles of the draft ("le président Ousmane Sonko") that no source title gives to that person:
 * the fact check finds the name and the word "président" separately, not who holds which office.
 */
export function ungroundedRoles(d: Pick<TrendDraft, 'title' | 'summary' | 'context'>, titles: string[]): string[] {
  const sourced = titles.flatMap((title) => namedRoles(title));
  const missing = new Set<string>();
  for (const sentence of [d.title, d.summary, ...d.context]) {
    for (const r of namedRoles(sentence)) {
      const ok = sourced.some((s) => s.role === r.role && s.name.some((n) => r.name.includes(n)));
      if (!ok) missing.add(r.label);
    }
  }
  return [...missing];
}

/** The trend a subject (its words and first titles) belongs to, faded ones included; null when unsure. */
export function matchTrendForTopic(
  topic: { words: string[]; titles: string[] },
  trends: Pick<Trend, 'slug' | 'title' | 'summary' | 'hashtags'>[],
): string | null {
  const words = new Set([...topic.words, ...keywords(topic.titles.slice(0, 3).join(' '))]);
  const scored = trends
    .map((t) => {
      const trendWords = keywords([t.title, t.summary, ...t.hashtags, t.slug.replaceAll('-', ' ')].join(' '));
      // One of the subject's own words must be in the trend, and two words in common at least.
      const core = topic.words.some((w) => trendWords.includes(w));
      const shared = trendWords.filter((w) => words.has(w)).length;
      return { slug: t.slug, score: core && shared >= 2 ? shared : 0 };
    })
    .filter((t) => t.score > 0)
    .sort((a, b) => b.score - a.score);
  if (scored.length === 0 || scored[0].score === scored[1]?.score) return null;
  return scored[0].slug;
}
