'use client';

import { useEffect, useRef, useState } from 'react';
import { readPlayerMessage } from '@/lib/tiktok-player';

type Status = 'idle' | 'loading' | 'ready' | 'missing' | 'unknown';

interface TikTokCheckProps {
  sourceId: string;
  onMissing: (missing: boolean) => void;
}

const TIMEOUT_MS = 12_000;

/**
 * Loads the official player to see whether the video exists, on tap only. Muted autoplay is required:
 * otherwise the player stays silent. No answer is not a refusal.
 */
export default function TikTokCheck({ sourceId, onMissing }: TikTokCheckProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const started = status !== 'idle';

  useEffect(() => {
    if (!started) return;
    const onMessage = (event: MessageEvent) => {
      if (!frame.current || event.source !== frame.current.contentWindow) return;
      const signal = readPlayerMessage(event.origin, event.data);
      if (!signal) return;
      setStatus(signal);
      onMissing(signal === 'missing');
    };
    window.addEventListener('message', onMessage);
    const timer = setTimeout(() => setStatus((s) => (s === 'loading' ? 'unknown' : s)), TIMEOUT_MS);
    return () => {
      window.removeEventListener('message', onMessage);
      clearTimeout(timer);
    };
  }, [started, onMissing]);

  if (status === 'idle') {
    return (
      <button
        type="button"
        onClick={() => setStatus('loading')}
        className="w-full rounded-full border border-gray-300 py-3 text-sm font-bold text-gray-900 hover:bg-gray-50"
      >
        Vérifier la vidéo (charge TikTok)
      </button>
    );
  }

  return (
    <div>
      <p role="status" className={`mb-2 text-sm font-medium ${status === 'missing' ? 'text-red-700' : 'text-gray-700'}`}>
        {status === 'loading' && 'Vérification…'}
        {status === 'ready' && 'Vidéo trouvée. Tu peux recopier sa légende comme titre.'}
        {status === 'missing' && 'TikTok ne trouve pas cette vidéo : elle est supprimée, privée ou le lien est faux.'}
        {status === 'unknown' && 'TikTok n’a pas répondu. Vérifie à l’œil que la vidéo s’affiche, tu peux quand même l’envoyer.'}
      </p>
      <iframe
        ref={frame}
        className="mx-auto block aspect-[9/16] h-[min(60vh,520px)] rounded-xl bg-black"
        src={`https://www.tiktok.com/player/v1/${sourceId}?autoplay=1&muted=1&description=1&rel=0`}
        title="Aperçu de la vidéo TikTok"
        allow="autoplay; encrypted-media; fullscreen"
      />
    </div>
  );
}
