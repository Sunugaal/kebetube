export type Platform = 'YouTube' | 'TikTok' | 'Instagram';

export type Category = 'music' | 'comedy' | 'culture' | 'society' | 'sports';

export interface Video {
  id: string;
  title: string;
  creatorName: string;
  platform: Platform;
  category: Category;
  thumbnailUrl: string;
  /** Display string for now ("2h ago"); becomes an ISO date once a real backend exists. */
  publishedAt: string;
  duration: string;
  views: string;
  likes: string;
  contextLabel: string;
  contextBullets: string[];
  reactions: string[];
  relatedIds: string[];
  /** YouTube video id. Absent = no playable source yet (player shows a placeholder). */
  embedId?: string;
}

export interface Collection {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  videoIds: string[];
  curatorName: string;
}

export interface Creator {
  name: string;
  slug: string;
  videoCount: number;
  platforms: Platform[];
}
