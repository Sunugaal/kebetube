import Link from 'next/link';
import FeedFilters from '@/components/FeedFilters';
import TrendCard from '@/components/TrendCard';
import { getTrends, getVideos } from '@/lib/data';
import { CATEGORY_LABELS } from '@/lib/format';
import type { Category } from '@/types';

export const dynamic = 'force-dynamic';

export default async function AppHome() {
  const [videos, trends] = await Promise.all([getVideos(), getTrends()]);
  const live = trends.filter((t) => t.status !== 'retombee');
  const countFor = (slug: string) => videos.filter((v) => v.trendSlugs.includes(slug)).length;
  const categories = (Object.keys(CATEGORY_LABELS) as Category[])
    .filter((id) => videos.some((v) => v.category === id))
    .map((id) => ({ id, label: CATEGORY_LABELS[id] }));

  return (
    <div className="mx-auto max-w-md">
      {live.length > 0 && (
        <section className="pt-4">
          <div className="mb-3 flex items-baseline justify-between px-4">
            <h2 className="text-lg font-bold">Tendances du moment</h2>
            <Link href="/app/tendances" className="text-sm font-medium text-red-600">
              Tout voir
            </Link>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 pb-4">
            {live.map((trend) => (
              <TrendCard key={trend.slug} trend={trend} videoCount={countFor(trend.slug)} compact />
            ))}
          </div>
        </section>
      )}
      <h2 className="px-4 pt-2 text-lg font-bold">Dernières vidéos</h2>
      <FeedFilters videos={videos} categories={categories} />
    </div>
  );
}
