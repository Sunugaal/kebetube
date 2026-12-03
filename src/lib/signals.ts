/**
 * Signals sent by pluggable inputs (docs/prd-collecte-x.md): a post that talks about a subject.
 * The app only stores public text and a public handle, never a photo or a location. Pure, so it is
 * tested without a database.
 */
import { isExcluded } from '../../scripts/collecte/core.mjs';

export interface SignalInput {
  source: string;
  author: string;
  title: string;
  url: string;
  publishedAt: string;
  engagement: number;
}

/** Hours a signal stays useful: older ones are refused, like the collection's other signals. */
export const SIGNAL_MAX_AGE_HOURS = 48;
/** Days a signal is kept before deletion. */
export const SIGNAL_RETENTION_DAYS = 7;
const MAX_SIGNALS = 200;

/** Post text without links, mentions, hashtags signs or emojis, 280 characters at most. */
export function cleanSignalText(text: string): string {
  return text
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/@[\w.]+/g, ' ')
    .replace(/#/g, '')
    .replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, ' ')
    .replace(/[^\p{L}\p{N}\p{P}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 280);
}

function httpsUrl(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 500) return null;
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && !u.username && !u.password ? u.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Usable signals, and how many were left out (too old, invalid, forbidden by the charter). Null when
 * the body itself is not usable. One bad signal does not refuse the others: inputs are noisy.
 */
export function parseSignals(body: unknown, now: number): { signals: SignalInput[]; skipped: number } | null {
  const list = body && typeof body === 'object' ? (body as { signals?: unknown }).signals : undefined;
  if (!Array.isArray(list) || list.length > MAX_SIGNALS) return null;
  const signals: SignalInput[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    const raw = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
    const source = typeof raw.source === 'string' ? raw.source.trim().toLowerCase() : '';
    const author = typeof raw.author === 'string' ? raw.author.trim().replace(/^@/, '').slice(0, 80) : '';
    const title = typeof raw.title === 'string' ? cleanSignalText(raw.title) : '';
    const url = httpsUrl(raw.url);
    const published = typeof raw.publishedAt === 'string' ? Date.parse(raw.publishedAt) : NaN;
    const engagement = Number.isInteger(raw.engagement) && (raw.engagement as number) >= 0 ? (raw.engagement as number) : 0;
    const fresh = published <= now + 3600_000 && now - published <= SIGNAL_MAX_AGE_HOURS * 3600_000;
    if (!/^[a-z0-9][a-z0-9:-]{0,39}$/.test(source) || !author || title.length < 10 || !url || !fresh || seen.has(url)) continue;
    if (isExcluded(title)) continue;
    seen.add(url);
    signals.push({ source, author, title, url, publishedAt: new Date(published).toISOString(), engagement });
  }
  return { signals, skipped: list.length - signals.length };
}
