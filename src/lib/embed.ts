/**
 * Pure helpers to recognise YouTube / TikTok links and build embed URLs.
 * No path aliases here: this file is also imported by scripts/add-video.ts (run with plain Node).
 */
export type Platform = 'youtube' | 'tiktok';

export interface ParsedVideoUrl {
  platform: Platform;
  /** Platform-side id; null for TikTok short links (vm.tiktok.com) that must be resolved first. */
  sourceId: string | null;
  url: string;
}

const YT_ID = /^[A-Za-z0-9_-]{11}$/;
const TT_ID = /^\d{8,25}$/;

export function parseVideoUrl(input: string): ParsedVideoUrl | null {
  let u: URL;
  try {
    u = new URL(input.trim());
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^(www\.|m\.)/, '');

  if (host === 'youtu.be') {
    const id = u.pathname.slice(1).split('/')[0];
    return YT_ID.test(id) ? yt(id) : null;
  }
  if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'music.youtube.com') {
    const v = u.searchParams.get('v');
    if (v && YT_ID.test(v)) return yt(v);
    const m = u.pathname.match(/^\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})/);
    return m ? yt(m[1]) : null;
  }

  if (host === 'tiktok.com') {
    const m = u.pathname.match(/^\/@[^/]+\/(?:video|photo)\/(\d+)/) ?? u.pathname.match(/^\/(?:embed\/v2|player\/v1)\/(\d+)/);
    if (m && TT_ID.test(m[1])) {
      const user = u.pathname.match(/^\/(@[^/]+)/)?.[1];
      const url = user ? `https://www.tiktok.com/${user}/video/${m[1]}` : `https://www.tiktok.com/video/${m[1]}`;
      return { platform: 'tiktok', sourceId: m[1], url };
    }
    // e.g. https://www.tiktok.com/t/ZMxyz/ short links
    if (u.pathname.startsWith('/t/')) return { platform: 'tiktok', sourceId: null, url: u.toString() };
    return null;
  }
  if (host === 'vm.tiktok.com' || host === 'vt.tiktok.com') {
    return { platform: 'tiktok', sourceId: null, url: u.toString() };
  }
  return null;
}

function yt(id: string): ParsedVideoUrl {
  return { platform: 'youtube', sourceId: id, url: `https://www.youtube.com/watch?v=${id}` };
}

export function videoIdFor(platform: Platform, sourceId: string): string {
  return `${platform === 'youtube' ? 'yt' : 'tt'}-${sourceId}`;
}

export function embedUrl(platform: Platform, sourceId: string): string {
  return platform === 'youtube'
    ? `https://www.youtube-nocookie.com/embed/${sourceId}?autoplay=1&rel=0&playsinline=1`
    : `https://www.tiktok.com/player/v1/${sourceId}?autoplay=1&rel=0`;
}

export function oembedUrl(platform: Platform, url: string): string {
  return platform === 'youtube'
    ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`
    : `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`;
}

/** Stable, high-resolution YouTube thumbnail (no expiry, unlike TikTok's signed thumbnail URLs). */
export function youtubeThumbnail(sourceId: string): string {
  return `https://i.ytimg.com/vi/${sourceId}/hqdefault.jpg`;
}
