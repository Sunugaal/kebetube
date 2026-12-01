'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';

interface TurnstileApi {
  render: (el: HTMLElement, options: Record<string, unknown>) => string | undefined;
  remove: (id: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

interface TurnstileProps {
  siteKey: string;
  action: string;
  onToken: (token: string | null) => void;
}

/** Cloudflare anti-robot widget. Remount it (change `key`) to get a new token: each is single use. */
export default function Turnstile({ siteKey, action, onToken }: TurnstileProps) {
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const api = window.turnstile;
    if (!ready || !api || !box.current) return;
    const id = api.render(box.current, {
      sitekey: siteKey,
      action,
      language: 'fr',
      theme: 'light',
      size: 'flexible',
      callback: (token: string) => {
        setFailed(false);
        onToken(token);
      },
      'expired-callback': () => onToken(null),
      'error-callback': () => {
        onToken(null);
        setFailed(true);
      },
    });
    return () => {
      if (id) api.remove(id);
    };
  }, [ready, siteKey, action, onToken]);

  return (
    <div>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => setReady(true)}
        onError={() => setFailed(true)}
      />
      <div ref={box} className="min-h-[65px]" />
      {failed && (
        <p role="alert" className="mt-1 text-xs text-red-700">
          La vérification anti-robot n’a pas pu se charger. Vérifie ta connexion ou ton bloqueur, puis recharge la page.
        </p>
      )}
    </div>
  );
}
