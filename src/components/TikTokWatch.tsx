'use client';

import { useEffect, useRef, useState } from 'react';

interface Account {
  handle: string;
  name: string;
  type: string;
  priority: number;
}

const EMBED_SCRIPT = 'https://www.tiktok.com/embed.js';

/** Official creator profile embed (up to ten recent videos). embed.js scans the page each time it runs. */
function Profile({ handle }: { handle: string }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = box.current;
    if (!host) return;
    const quote = document.createElement('blockquote');
    quote.className = 'tiktok-embed';
    quote.cite = `https://www.tiktok.com/@${handle}`;
    quote.dataset.uniqueId = handle;
    quote.dataset.embedType = 'creator';
    quote.style.cssText = 'max-width:780px;min-width:288px;margin:0';
    quote.append(document.createElement('section'));
    const script = document.createElement('script');
    script.src = EMBED_SCRIPT;
    script.async = true;
    host.append(quote, script);
    return () => host.replaceChildren();
  }, [handle]);

  return <div ref={box} className="min-h-[300px]" />;
}

export default function TikTokWatch({ accounts }: { accounts: Account[] }) {
  // One account at a time: each profile loads a whole TikTok page.
  const [open, setOpen] = useState<string | null>(null);

  return (
    <ul className="space-y-3">
      {accounts.map((a) => {
        const isOpen = open === a.handle;
        return (
          <li key={a.handle} className="rounded-2xl bg-white p-4 shadow-sm">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : a.handle)}
              className="flex w-full items-center justify-between gap-3 text-left"
            >
              <span className="min-w-0">
                <span className="block truncate font-bold">{a.name}</span>
                <span className="block truncate text-xs text-gray-600">
                  @{a.handle} · {a.type}
                </span>
              </span>
              <span className="shrink-0 text-sm font-bold text-red-600">{isOpen ? 'Fermer' : 'Voir'}</span>
            </button>
            {isOpen && (
              <div className="mt-3">
                <Profile key={a.handle} handle={a.handle} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
