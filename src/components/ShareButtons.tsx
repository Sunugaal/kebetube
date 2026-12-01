'use client';

import { useState } from 'react';

interface ShareButtonsProps {
  /** Path of the page to share, e.g. "/app/video/yt-abc". The origin is taken from the browser. */
  path: string;
  title: string;
  hashtags?: string[];
  downloadCardUrl?: string;
}

/**
 * WhatsApp first (main sharing channel for the audience), then the phone's native share sheet
 * (TikTok, X, Instagram…), with copy-to-clipboard fallbacks. The link preview itself comes from
 * the page's Open Graph tags and image.
 */
export default function ShareButtons({ path, title, hashtags = [], downloadCardUrl }: ShareButtonsProps) {
  const [copied, setCopied] = useState<'link' | 'tags' | null>(null);

  const absoluteUrl = () => new URL(path, window.location.origin).toString();

  const copy = async (text: string, what: 'link' | 'tags') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // Clipboard can be blocked (insecure context, permissions); nothing else to do.
    }
  };

  const openWhatsApp = () => {
    const text = `${title}\n${absoluteUrl()}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const nativeShare = async () => {
    const url = absoluteUrl();
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // User closed the share sheet.
      }
    } else {
      await copy(url, 'link');
    }
  };

  const btn = 'flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors';

  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={openWhatsApp} className={`${btn} bg-[#25D366] text-white hover:bg-[#1ebe5b]`}>
        <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden>
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.6-.1 1.2z" />
        </svg>
        WhatsApp
      </button>
      <button type="button" onClick={nativeShare} className={`${btn} bg-gray-900 text-white hover:bg-gray-700`}>
        {copied === 'link' ? 'Lien copié' : 'Partager'}
      </button>
      {downloadCardUrl && (
        <a
          href={downloadCardUrl}
          download
          className={`${btn} bg-red-50 text-red-700 hover:bg-red-100`}
        >
          Carte statut WhatsApp
        </a>
      )}
      {hashtags.length > 0 && (
        <button
          type="button"
          onClick={() => copy(hashtags.join(' '), 'tags')}
          className={`${btn} bg-gray-100 text-gray-800 hover:bg-gray-200`}
        >
          {copied === 'tags' ? 'Hashtags copiés' : 'Copier les hashtags'}
        </button>
      )}
    </div>
  );
}
