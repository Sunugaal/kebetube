'use client';

import { useEffect, useState } from 'react';
import type { ReactionCounts, ReactionKind } from '@/types';

interface ReactionBarProps {
  targetType: 'trend' | 'video';
  targetId: string;
  initialCounts?: ReactionCounts;
  allowReport?: boolean;
}

const LABELS: { kind: ReactionKind; label: string; emoji: string }[] = [
  { kind: 'valide', label: 'Validé', emoji: '👍' },
  { kind: 'polemique', label: 'Polémique', emoji: '🔥' },
  { kind: 'deja_vu', label: 'Déjà vu', emoji: '🔁' },
];

export default function ReactionBar({
  targetType,
  targetId,
  initialCounts = { valide: 0, polemique: 0, deja_vu: 0, userReaction: null },
  allowReport = false,
}: ReactionBarProps) {
  const [counts, setCounts] = useState<ReactionCounts>(initialCounts);
  const [busy, setBusy] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState(false);
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/reactions?targetType=${targetType}&targetId=${encodeURIComponent(targetId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: ReactionCounts | null) => {
        if (active && data) setCounts(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [targetType, targetId]);

  const react = async (kind: ReactionKind) => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/reactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetType, targetId, kind }),
      });
      if (res.ok) {
        setCounts((await res.json()) as ReactionCounts);
      } else {
        setFeedback('Réaction indisponible pour le moment.');
      }
    } catch {
      setFeedback('Erreur réseau.');
    } finally {
      setBusy(false);
    }
  };

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetType, targetId, reason }),
      });
      if (res.ok) {
        setReported(true);
        setReporting(false);
        setFeedback('Signalement enregistré. Merci pour votre vigilance.');
      } else {
        setFeedback('Impossible d’enregistrer le signalement.');
      }
    } catch {
      setFeedback('Erreur réseau.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="my-4 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {LABELS.map((item) => {
          const active = counts.userReaction === item.kind;
          return (
            <button
              key={item.kind}
              type="button"
              disabled={busy}
              onClick={() => react(item.kind)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'border-red-600 bg-red-50 text-red-700'
                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <span aria-hidden>{item.emoji}</span>
              <span>{item.label}</span>
              <span className="text-gray-500">{counts[item.kind]}</span>
            </button>
          );
        })}

        {allowReport && !reported && (
          <button
            type="button"
            onClick={() => setReporting((v) => !v)}
            className="ml-auto text-xs font-medium text-gray-400 hover:text-red-600"
          >
            Signaler
          </button>
        )}
      </div>

      {reporting && !reported && (
        <form onSubmit={submitReport} className="rounded-xl border border-gray-200 bg-gray-50 p-3 space-y-2">
          <label htmlFor="report-reason" className="block text-xs font-semibold text-gray-700">
            Pourquoi signaler cette vidéo ?
          </label>
          <input
            id="report-reason"
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={240}
            placeholder="Contenu trompeur, haineux, supprimé…"
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-red-600"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReporting(false)}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-200"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
            >
              Envoyer le signalement
            </button>
          </div>
        </form>
      )}

      {feedback && <p className="text-xs text-gray-600">{feedback}</p>}
    </div>
  );
}
