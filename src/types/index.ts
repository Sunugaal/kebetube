export interface Video {
  id: string;
  title: string;
  creatorName: string;
  platform: 'YouTube' | 'TikTok' | 'Instagram';
  thumbnailUrl: string;
  publishedAt: string;
  views: string;
  likes: string;
  contextLabel: string;
  contextBullets: string[];
  reactions: string[];
  relatedIds: string[];
  embedId: string; // Used for the YouTube placeholder
}

export interface Collection {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  videoIds: string[];
  curatorName: string;
}
