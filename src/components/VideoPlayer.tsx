'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { embedUrl } from '@/lib/embed';
import { readPlayerMessage } from '@/lib/tiktok-player';
import type { Platform } from '@/types';

interface VideoPlayerProps {
  platform: Platform;
  title: string;
  thumbnailUrl: string;
  sourceId?: string;
}

/**
 * Click-to-load player ("facade"): shows the thumbnail and loads the YouTube or TikTok
 * iframe only when the user taps play. Saves mobile data and avoids third-party cookies
 * until the user opts in. TikTok videos are vertical, so the frame switches to 9:16.
 */
export default function VideoPlayer({ platform, title, thumbnailUrl, sourceId }: VideoPlayerProps) {
  const [playing, setPlaying] = useState(false);
  const player = useRef<HTMLIFrameElement>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!playing || platform !== 'tiktok') return;
    const onMessage = (event: MessageEvent) => {
      if (event.source !== player.current?.contentWindow) return;
      if (readPlayerMessage(event.origin, event.data) === 'missing') setMissing(true);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [playing, platform]);

  const frame =
    platform === 'tiktok' ? 'mx-auto aspect-[9/16] h-[min(65vh,604px)]' : 'aspect-video w-full';

  return (
    <div className="bg-black">
      {missing && (
        <p role="status" className="bg-amber-50 p-3 text-center text-sm text-amber-900">
          Cette vidéo n’est plus disponible sur TikTok.
        </p>
      )}
      <div className={`relative ${frame}`}>
        {playing && sourceId ? (
          <iframe
            ref={player}
            className="absolute inset-0 h-full w-full"
            src={embedUrl(platform, sourceId)}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <>
            <Image
              src={thumbnailUrl}
              alt=""
              fill
              priority
              unoptimized={thumbnailUrl.startsWith('/api/')}
              className="object-cover opacity-70"
              sizes="(max-width: 448px) 100vw, 448px"
            />
            <div className="absolute inset-0 flex items-center justify-center">
              {sourceId ? (
                <button
                  type="button"
                  onClick={() => setPlaying(true)}
                  aria-label={`Lire : ${title}`}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600/90 transition-transform hover:scale-110"
                >
                  <svg className="h-8 w-8 fill-current text-white" viewBox="0 0 24 24" aria-hidden>
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </button>
              ) : (
                <span className="rounded-full bg-black/70 px-4 py-2 text-sm font-medium text-white">
                  Vidéo d’exemple, pas encore de source
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
