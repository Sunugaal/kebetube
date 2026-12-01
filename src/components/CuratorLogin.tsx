'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function CuratorLogin() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/veille/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        router.refresh();
        return;
      }
      setError(((await res.json()) as { error?: string }).error ?? 'Connexion impossible.');
    } catch {
      setError('Erreur réseau, réessaie dans un instant.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="mt-4 max-w-sm space-y-4 rounded-2xl bg-white p-5 shadow-sm">
      <div>
        <label htmlFor="curator-password" className="mb-1 block text-sm font-bold text-gray-900">
          Mot de passe des curateurs
        </label>
        <input
          id="curator-password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
        />
      </div>
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-full bg-red-600 py-3 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"
      >
        {busy ? 'Vérification…' : 'Entrer'}
      </button>
    </form>
  );
}
