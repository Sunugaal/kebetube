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
