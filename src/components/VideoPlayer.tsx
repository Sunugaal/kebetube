'use client';

import { useState } from 'react';
import Image from 'next/image';

interface VideoPlayerProps {
  title: string;
  thumbnailUrl: string;
  embedId?: string;
}

/**
 * Click-to-load YouTube player ("facade" pattern): shows the thumbnail and only
 * loads the YouTube iframe once the user taps play. Keeps the page light on
 * mobile data and avoids third-party cookies until the user opts in.
 */
export default function VideoPlayer({ title, thumbnailUrl, embedId }: VideoPlayerProps) {
  const [playing, setPlaying] = useState(false);

  if (playing && embedId) {
    return (
      <div className="aspect-video w-full bg-black">
        <iframe
          className="h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${embedId}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <div className="relative aspect-video w-full bg-black">
      <Image src={thumbnailUrl} alt="" fill priority className="object-cover opacity-70" sizes="(max-width: 448px) 100vw, 448px" />
      <div className="absolute inset-0 flex items-center justify-center">
        {embedId ? (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`Play ${title}`}
            className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600/90 transition-transform hover:scale-110"
          >
            <svg className="h-8 w-8 fill-current text-white" viewBox="0 0 24 24" aria-hidden>
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
        ) : (
          <span className="rounded-full bg-black/70 px-4 py-2 text-sm font-medium text-white">
            Video source coming soon
          </span>
        )}
      </div>
    </div>
  );
}
