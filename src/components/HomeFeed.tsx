import Link from 'next/link';
import FeedFilters from '@/components/FeedFilters';
import TrendCard from '@/components/TrendCard';
import { getTrends, getVideos } from '@/lib/data';
import { CATEGORY_LABELS } from '@/lib/format';
import type { Category } from '@/types';

export default async function HomeFeed() {
  const [videos, trends] = await Promise.all([getVideos(), getTrends()]);
  const live = trends.filter((t) => t.status !== 'retombee');
  const countFor = (slug: string) => videos.filter((v) => v.trendSlugs.includes(slug)).length;
  const categories = (Object.keys(CATEGORY_LABELS) as Category[])
    .filter((id) => videos.some((v) => v.category === id))
    .map((id) => ({ id, label: CATEGORY_LABELS[id] }));

  return (
    <div className="w-full">
      {live.length > 0 && (
        <section className="pt-4 lg:pt-6">
          <div className="mb-3 flex items-baseline justify-between px-4 lg:px-6">
            <h2 className="text-lg font-bold lg:text-xl">Tendances du moment</h2>
            <Link href="/app/tendances" className="text-sm font-medium text-red-600 hover:underline">
              Tout voir
            </Link>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 pb-4 md:grid md:grid-cols-2 md:overflow-visible lg:grid-cols-3 lg:px-6 xl:grid-cols-4">
            {live.map((trend) => (
              <TrendCard key={trend.slug} trend={trend} videoCount={countFor(trend.slug)} compact />
            ))}
          </div>
        </section>
      )}
      <h2 className="px-4 pt-2 text-lg font-bold lg:px-6 lg:text-xl">Dernières vidéos</h2>
      <FeedFilters videos={videos} categories={categories} />
    </div>
  );
}
