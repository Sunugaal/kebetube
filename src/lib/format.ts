import type { Category, Platform, TrendStatus } from '@/types';

export const CATEGORY_LABELS: Record<Category, string> = {
  musique: 'Musique',
  humour: 'Humour',
  culture: 'Culture',
  societe: 'Société',
  sport: 'Sport',
  religion: 'Religion',
};

export const PLATFORM_LABELS: Record<Platform, string> = {
  youtube: 'YouTube',
  tiktok: 'TikTok',
};

export const STATUS_LABELS: Record<TrendStatus, string> = {
  montante: 'En train de monter',
  'au-pic': 'Au pic',
  retombee: 'Retombée',
};

const rtf = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });
const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];

/** "il y a 3 heures", "hier"… `now` is injectable for tests. */
export function relativeTime(iso: string, now: Date = new Date()): string {
  const seconds = Math.round((new Date(iso).getTime() - now.getTime()) / 1000);
  for (const [unit, size] of STEPS) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return "à l'instant";
}

/** Lower-case, accent-free form used to compare search terms ("Sénégal" → "senegal"). */
/** Title typed by a person: one clean line, 3 to 140 characters, no link. Undefined when unusable. */
export function cleanTitle(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const title = value
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return title.length >= 3 && title.length <= 140 && !/https?:|www\./i.test(title) ? title : undefined;
}

/** Creator display name sent by a collector (Apify): 1 to 80 characters, no link. */
export function cleanCreatorName(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const name = value
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return name.length >= 1 && name.length <= 80 && !/https?:|www\./i.test(name) ? name : undefined;
}

/** TikTok image CDNs only: the server downloads this URL, so any other host is refused (SSRF). */
const TIKTOK_IMAGE_HOST = /(^|\.)(tiktokcdn|tiktokcdn-us|tiktokcdn-eu|ibyteimg|byteimg)\.com$/;

export function tiktokImageUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > 2048) return undefined;
  try {
    const u = new URL(value.trim());
    return u.protocol === 'https:' && !u.username && !u.password && !u.port && TIKTOK_IMAGE_HOST.test(u.hostname) ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9#@\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugify(value: string): string {
  return normalize(value).replace(/[#@]/g, '').replace(/\s+/g, '-');
}
