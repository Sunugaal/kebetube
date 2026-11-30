/**
 * Data access layer.
 *
 * Every page reads content through these functions — never by importing the
 * JSON files directly. Swapping the mock JSON for a real API or database later
 * means changing this file only. Functions are async on purpose so the call
 * sites already have the right shape for a network-backed source.
 */
import videosData from '@/data/videos.json';
import collectionsData from '@/data/collections.json';
import type { Category, Collection, Creator, Video } from '@/types';

const videos = videosData as Video[];
const collections = collectionsData as Collection[];

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'music', label: 'Music' },
  { id: 'comedy', label: 'Comedy' },
  { id: 'culture', label: 'Culture' },
  { id: 'society', label: 'Society' },
  { id: 'sports', label: 'Sports' },
];

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export async function getVideos(): Promise<Video[]> {
  return videos;
}

export async function getVideo(id: string): Promise<Video | undefined> {
  return videos.find((v) => v.id === id);
}

export async function getVideosByIds(ids: string[]): Promise<Video[]> {
  // Preserve the order given by `ids` (curated order matters for collections).
  return ids.map((id) => videos.find((v) => v.id === id)).filter((v): v is Video => Boolean(v));
}

export async function getCollections(): Promise<Collection[]> {
  return collections;
}

export async function getCollection(id: string): Promise<Collection | undefined> {
  return collections.find((c) => c.id === id);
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
  return [...byName.values()].sort((a, b) => b.videoCount - a.videoCount || a.name.localeCompare(b.name));
}

export async function getVideosByCreator(slug: string): Promise<Video[]> {
  return videos.filter((v) => slugify(v.creatorName) === slug);
}
