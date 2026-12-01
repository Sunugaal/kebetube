'use client';

import { useCallback, useState } from 'react';
import TikTokCheck from '@/components/TikTokCheck';
import Turnstile from '@/components/Turnstile';
import { parseVideoUrl } from '@/lib/embed';
import { CATEGORY_LABELS } from '@/lib/format';
import type { Category, Trend } from '@/types';

interface SubmitVideoFormProps {
  initialUrl: string;
  trends: Trend[];
  turnstile: { siteKey: string; action: string } | null;
}

export default function SubmitVideoForm({ initialUrl, trends, turnstile }: SubmitVideoFormProps) {
  const [url, setUrl] = useState(initialUrl);
  const [category, setCategory] = useState<Category>('culture');
  const [trendSlug, setTrendSlug] = useState('');
  const [title, setTitle] = useState('');
  const parsed = parseVideoUrl(url);
  const isTikTok = parsed?.platform === 'tiktok';
  const tiktokId = isTikTok ? parsed.sourceId : null; // null for a short link: nothing to load
  const [missingId, setMissingId] = useState<string | null>(null);
  const isMissing = tiktokId !== null && missingId === tiktokId;
  const onMissing = useCallback((missing: boolean) => setMissingId(missing ? tiktokId : null), [tiktokId]);
  const [note, setNote] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [token, setToken] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0); // remounts the widget: a token works once
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ title: string; message: string } | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, category, trendSlug: trendSlug || undefined, note: note || undefined, title: (isTikTok && title.trim()) || undefined, website, turnstileToken: token ?? undefined }),
      });
      const data = (await res.json()) as { error?: string; message?: string; video?: { title: string } };
      if (!res.ok) {
        setError(data.error || 'Envoi impossible.');
        return;
      }
      setSuccess({
        title: data.video?.title || 'Vidéo enregistrée',
        message: data.message || 'Merci ! Ta proposition sera relue avant publication.',
      });
      setUrl('');
      setTitle('');
      setNote('');
    } catch {
      setError('Erreur réseau, réessaie dans un instant.');
    } finally {
      setSubmitting(false);
      setToken(null);
      setAttempt((n) => n + 1);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl bg-white p-5 shadow-sm">
      <div>
        <label htmlFor="video-url" className="mb-1 block text-sm font-bold text-gray-900">
          Lien YouTube ou TikTok *
        </label>
        <input
          id="video-url"
          type="url"
          required
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=… ou https://www.tiktok.com/…"
          className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
        />
      </div>

      {tiktokId && <TikTokCheck key={tiktokId} sourceId={tiktokId} onMissing={onMissing} />}

      {isTikTok && (
        <div>
          <label htmlFor="video-title" className="mb-1 block text-sm font-bold text-gray-900">
            Titre de la vidéo (optionnel)
          </label>
          <input
            id="video-title"
            type="text"
            minLength={3}
            maxLength={140}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-describedby="video-title-help"
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
          />
          <p id="video-title-help" className="mt-1 text-xs text-gray-600">
            TikTok ne nous donne pas toujours le titre. Recopie la légende ou décris la vidéo.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="video-category" className="mb-1 block text-sm font-bold text-gray-900">
            Catégorie *
          </label>
          <select
            id="video-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
          >
            {(Object.keys(CATEGORY_LABELS) as Category[]).map((key) => (
              <option key={key} value={key}>
                {CATEGORY_LABELS[key]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="video-trend" className="mb-1 block text-sm font-bold text-gray-900">
            Tendance liée (optionnel)
          </label>
          <select
            id="video-trend"
            value={trendSlug}
            onChange={(e) => setTrendSlug(e.target.value)}
            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
          >
            <option value="">Aucune / nouvelle tendance</option>
            {trends.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="video-note" className="mb-1 block text-sm font-bold text-gray-900">
          Pourquoi ça fait parler ? (optionnel)
        </label>
        <input
          id="video-note"
          type="text"
          maxLength={240}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ex : le passage à 1:20 explique l’expression wolof…"
          className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
        />
      </div>

      {/* Honeypot anti-spam */}
      <div className="hidden" aria-hidden>
        <label htmlFor="website">Site web</label>
        <input id="website" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" />
      </div>

      {turnstile && <Turnstile key={attempt} siteKey={turnstile.siteKey} action={turnstile.action} onToken={setToken} />}

      {error && <div className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{error}</div>}
      {success && (
        <div className="rounded-xl bg-green-50 p-3 text-sm text-green-800">
          <div className="font-bold">{success.title}</div>
          <div>{success.message}</div>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting || isMissing || (turnstile !== null && !token)}
        className="w-full rounded-full bg-red-600 py-3 text-sm font-bold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
      >
        {submitting ? 'Vérification du lien…' : 'Proposer cette vidéo'}
      </button>
    </form>
  );
}
