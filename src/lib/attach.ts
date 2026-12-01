/** Suggest the trend a collected video belongs to. Pure; a curator still publishes. */
import { keywords } from '../../scripts/collecte/core.mjs';
import type { Trend } from '@/types';

/**
 * The trend sharing the most significant words with the title, or null when unsure. Two shared words
 * with the trend's title, summary and hashtags are needed, or every word of its slug ("thiaroye-44").
 * Faded trends are never suggested, and a tie between two trends suggests none.
 */
export function suggestTrend(title: string, trends: Trend[]): string | null {
  const words = new Set(keywords(title));
  const scored = trends
    .filter((t) => t.status !== 'retombee')
    .map((t) => {
      const shared = keywords([t.title, t.summary, ...t.hashtags].join(' ')).filter((w) => words.has(w)).length;
      const slugWords = keywords(t.slug.replaceAll('-', ' '));
      const wholeSlug = slugWords.length > 0 && slugWords.every((w) => words.has(w));
      return { slug: t.slug, score: shared >= 2 || wholeSlug ? shared + (wholeSlug ? 1 : 0) : 0 };
    })
    .filter((t) => t.score > 0)
    .sort((a, b) => b.score - a.score);
  if (scored.length === 0 || scored[0].score === scored[1]?.score) return null;
  return scored[0].slug;
}
