export type Platform = 'youtube' | 'tiktok';

export type Category = 'musique' | 'humour' | 'culture' | 'societe' | 'sport' | 'religion';

export type TrendStatus = 'montante' | 'au-pic' | 'retombee';

export type VideoStatus = 'published' | 'pending' | 'rejected' | 'hidden';

export type ReactionKind = 'valide' | 'polemique' | 'deja_vu';

export interface Video {
  /** Stable internal id, e.g. "yt-dQw4w9WgXcQ" or "tt-7031478613688222725". */
  id: string;
  platform: Platform;
  /** Platform-side id used to build the embed. Absent = no playable source yet. */
  sourceId?: string;
  /** Canonical link to the video on its platform. */
  url?: string;
  title: string;
  creatorName: string;
  creatorUrl?: string;
  thumbnailUrl: string;
  category: Category;
  /** Slugs of the trends this video belongs to (a video can sit in several). */
  trendSlugs: string[];
  /** ISO date the video was added to Kebetube (oEmbed gives no upload date). */
  addedAt: string;
  /** Optional one-line note specific to this video; the cultural context lives on the trend. */
  note?: string;
  status?: VideoStatus;
}

export interface Trend {
  slug: string;
  title: string;
  /** One sentence shown on cards and in link previews. */
  summary: string;
  /** 2–4 short points of cultural context, written by the curators. */
  context: string[];
  hashtags: string[];
  status: TrendStatus;
  category: Category;
  startedAt: string;
  updatedAt: string;
  /** Last time a source spoke about it (collection, linked video); drives the status. */
  lastSignalAt?: string;
}

export interface Creator {
  name: string;
  slug: string;
  videoCount: number;
  platforms: Platform[];
}

export interface ReactionCounts {
  valide: number;
  polemique: number;
  deja_vu: number;
  userReaction: ReactionKind | null;
}

export type TopicStatus = 'new' | 'used' | 'ignored';

/** A subject carried by at least two sources, proposed to the curators (never shown publicly). */
export interface ConfirmedTopic {
  id: number;
  title: string;
  words: string[];
  sources: string[];
  titles: string[];
  status: TopicStatus;
  firstSeenAt: string;
  lastSeenAt: string;
}
