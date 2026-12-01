import type { Metadata } from 'next';
import TrendCard from '@/components/TrendCard';
import { getTrends, getVideos } from '@/lib/data';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Tendances | Kebetube' };

export default async function TrendsPage() {
  const [trends, videos] = await Promise.all([getTrends(), getVideos()]);
  const countFor = (slug: string) => videos.filter((v) => v.trendSlugs.includes(slug)).length;
  const live = trends.filter((t) => t.status !== 'retombee');
  const past = trends.filter((t) => t.status === 'retombee');

  return (
    <div className="mx-auto max-w-6xl p-4 lg:p-6">
      <h1 className="mb-1 text-2xl font-bold">Tendances</h1>
      <p className="mb-6 text-sm text-gray-500">Ce qui fait parler le Sénégal et la diaspora, avec le contexte.</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {live.map((t) => (
          <TrendCard key={t.slug} trend={t} videoCount={countFor(t.slug)} />
        ))}
      </div>
      {past.length > 0 && (
        <>
          <h2 className="mb-3 mt-8 text-lg font-bold text-gray-700">Récemment retombées</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {past.map((t) => (
              <TrendCard key={t.slug} trend={t} videoCount={countFor(t.slug)} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
