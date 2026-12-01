import type { Metadata } from 'next';
import TrendCard from '@/components/TrendCard';
import VideoCard from '@/components/VideoCard';
import { getVideos, logSearch, search } from '@/lib/data';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Recherche | Kebetube' };

interface PageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchPage({ searchParams }: PageProps) {
  const q = ((await searchParams).q ?? '').trim();
  const [results, allVideos] = await Promise.all([search(q), q ? getVideos() : Promise.resolve([])]);
  if (q) {
    await logSearch(q, results.trends.length + results.videos.length);
  }
  const countFor = (slug: string) => allVideos.filter((v) => v.trendSlugs.includes(slug)).length;
  const empty = q && results.trends.length === 0 && results.videos.length === 0;

  return (
    <div className="mx-auto max-w-6xl p-4 lg:p-6">
      <form action="/app/recherche" method="get" role="search" className="mx-auto mb-6 max-w-2xl">
        <label htmlFor="q" className="sr-only">
          Rechercher
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          autoFocus={!q}
          placeholder="Une tendance, un créateur, un #hashtag…"
          className="w-full rounded-full border border-gray-300 bg-white px-5 py-3 text-base focus:outline-none focus:ring-2 focus:ring-red-600"
        />
      </form>

      {!q && <p className="text-center text-sm text-gray-500">Cherche par titre, créateur ou hashtag. Les accents sont facultatifs.</p>}

      {empty && (
        <p className="py-8 text-center text-sm text-gray-500">
          Aucun résultat pour « {q} ». On garde l’idée : bientôt, ces recherches nous aideront à trouver les vidéos qui manquent.
        </p>
      )}

      {results.trends.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-bold">Tendances</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.trends.map((t) => (
              <TrendCard key={t.slug} trend={t} videoCount={countFor(t.slug)} />
            ))}
          </div>
        </section>
      )}

      {results.videos.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">Vidéos</h2>
          <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {results.videos.map((v) => (
              <VideoCard key={v.id} video={v} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
