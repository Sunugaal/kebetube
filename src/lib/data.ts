/**
 * Data access layer — the ONLY place that reads content.
 *
 * Phase 1 reads JSON files committed in the repo (written by `npm run add-video`).
 * Phase 2 swaps the bodies of these functions for Postgres queries; pages don't change.
 */
import videosData from '@/data/videos.json';
import trendsData from '@/data/trends.json';
import { normalize, slugify } from '@/lib/format';
import type { Creator, Trend, TrendStatus, Video } from '@/types';

const videos = videosData as Video[];
const trends = trendsData as Trend[];

const byNewest = (a: Video, b: Video) => b.addedAt.localeCompare(a.addedAt);
const STATUS_ORDER: Record<TrendStatus, number> = { montante: 0, 'au-pic': 1, retombee: 2 };

export async function getVideos(): Promise<Video[]> {
  return [...videos].sort(byNewest);
}

export async function getVideo(id: string): Promise<Video | undefined> {
  return videos.find((v) => v.id === id);
}

/** Live trends first (rising, then peaking), most recently updated first within a status. */
export async function getTrends(): Promise<Trend[]> {
  return [...trends].sort(
    (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || b.updatedAt.localeCompare(a.updatedAt),
  );
}

export async function getTrend(slug: string): Promise<Trend | undefined> {
  return trends.find((t) => t.slug === slug);
}

export async function getTrendsBySlugs(slugs: string[]): Promise<Trend[]> {
  return slugs.map((s) => trends.find((t) => t.slug === s)).filter((t): t is Trend => Boolean(t));
}

export async function getVideosForTrend(slug: string): Promise<Video[]> {
  return videos.filter((v) => v.trendSlugs.includes(slug)).sort(byNewest);
}

/** Videos sharing a trend with `video`, then same category; never the video itself. */
export async function getRelatedVideos(video: Video, limit = 6): Promise<Video[]> {
  const others = videos.filter((v) => v.id !== video.id);
  const sameTrend = others.filter((v) => v.trendSlugs.some((s) => video.trendSlugs.includes(s)));
  const sameCategory = others.filter((v) => v.category === video.category && !sameTrend.includes(v));
  return [...sameTrend.sort(byNewest), ...sameCategory.sort(byNewest)].slice(0, limit);
}

export interface SearchResults {
  trends: Trend[];
  videos: Video[];
}

/**
 * Accent- and case-insensitive search over titles, creators, hashtags and context.
 * Every word of the query must match somewhere (AND), so "sabar dakar" narrows results.
 */
export async function search(query: string): Promise<SearchResults> {
  const words = normalize(query).replace(/[#@]/g, '').split(' ').filter(Boolean);
  if (words.length === 0) return { trends: [], videos: [] };
  const matches = (haystack: string) => {
    const h = normalize(haystack);
    return words.every((w) => h.includes(w));
  };

  const matchedTrends = (await getTrends()).filter((t) =>
    matches([t.title, t.summary, ...t.context, ...t.hashtags].join(' ')),
  );
  const trendSlugs = new Set(matchedTrends.map((t) => t.slug));
  const matchedVideos = (await getVideos()).filter(
    (v) => matches([v.title, v.creatorName, v.note ?? ''].join(' ')) || v.trendSlugs.some((s) => trendSlugs.has(s)),
  );
  return { trends: matchedTrends, videos: matchedVideos };
}

export async function getCreators(): Promise<Creator[]> {
  const byName = new Map<string, Creator>();
  for (const video of videos) {
    const existing = byName.get(video.creatorName);
    if (existing) {
      existing.videoCount += 1;
      if (!existing.platforms.includes(video.platform)) existing.platforms.push(video.platform);
    } else {
      byName.set(video.creatorName, {
        name: video.creatorName,
        slug: slugify(video.creatorName),
        videoCount: 1,
        platforms: [video.platform],
      });
    }
  }
  return [...byName.values()].sort((a, b) => b.videoCount - a.videoCount || a.name.localeCompare(b.name, 'fr'));
}
