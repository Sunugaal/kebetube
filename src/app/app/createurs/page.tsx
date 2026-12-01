import type { Metadata } from 'next';
import { getCreators } from '@/lib/data';
import { PLATFORM_LABELS } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Créateurs | Kebetube' };

export default async function CreatorsPage() {
  const creators = await getCreators();

  return (
    <div className="mx-auto max-w-5xl p-4 lg:p-6">
      <h1 className="mb-1 text-2xl font-bold">Créateurs</h1>
      <p className="mb-6 text-sm text-gray-500">Les voix derrière les tendances de la semaine.</p>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {creators.map((creator) => (
          <li key={creator.slug} className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 font-bold text-red-600" aria-hidden>
              {creator.name.charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-bold">{creator.name}</div>
              <div className="text-xs text-gray-500">
                {creator.videoCount} {creator.videoCount > 1 ? 'vidéos' : 'vidéo'} ·{' '}
                {creator.platforms.map((p) => PLATFORM_LABELS[p]).join(', ')}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
