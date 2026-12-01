/** Messages of the official TikTok player (developers.tiktok.com/doc/embed-player). Pure. */
export type TikTokPlayerSignal = 'ready' | 'missing' | null;

export const TIKTOK_ORIGIN = 'https://www.tiktok.com';
const INVALID_VIDEO = 1001;

/** `missing` only for the documented "no video found" code: a network or autoplay error proves nothing. */
export function readPlayerMessage(origin: string, data: unknown): TikTokPlayerSignal {
  if (origin !== TIKTOK_ORIGIN || !data || typeof data !== 'object') return null;
  const message = data as { type?: unknown; value?: unknown; 'x-tiktok-player'?: unknown };
  if (message['x-tiktok-player'] !== true) return null;
  if (message.type === 'onPlayerReady') return 'ready';
  if (message.type === 'onPlayerError') {
    const code = (message.value as { errorCode?: unknown } | null)?.errorCode;
    return code === INVALID_VIDEO ? 'missing' : null;
  }
  return null;
}
