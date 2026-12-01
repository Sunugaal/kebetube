import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ContextCard from '@/components/ContextCard';
import ReactionBar from '@/components/ReactionBar';
import RelativeTime from '@/components/RelativeTime';
import ShareButtons from '@/components/ShareButtons';
import VideoCard from '@/components/VideoCard';
import { getReactionCounts, getTrend, getVideosForTrend } from '@/lib/data';
import { CATEGORY_LABELS, STATUS_LABELS } from '@/lib/format';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const trend = await getTrend((await params).slug);
  if (!trend) return {};
  const title = `${trend.title} | Kebetube`;
  return {
    title,
    description: trend.summary,
    openGraph: { siteName: 'Kebetube', locale: 'fr_SN', title: trend.title, description: trend.summary, type: 'article' },
    twitter: { card: 'summary_large_image', title: trend.title, description: trend.summary },
  };
}

export default async function TrendPage({ params }: PageProps) {
  const { slug } = await params;
  const trend = await getTrend(slug);
  if (!trend) notFound();
  const [videos, reactions] = await Promise.all([
    getVideosForTrend(slug),
    getReactionCounts('trend', slug),
  ]);

  return (
    <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-12 lg:gap-8 lg:p-6">
      <div className="lg:col-span-5">
        <div className="bg-white p-4 lg:rounded-2xl lg:border lg:border-gray-100 lg:p-6">
          <div className="mb-2 flex items-center gap-2 text-xs text-gray-500">
            <span className="font-semibold uppercase tracking-wider text-red-600">{STATUS_LABELS[trend.status]}</span>
            <span>· {CATEGORY_LABELS[trend.category]}</span>
            <span>· <RelativeTime iso={trend.updatedAt} prefix="mise à jour " /></span>
          </div>
          <h1 className="mb-2 text-2xl font-bold leading-tight">{trend.title}</h1>
          <p className="mb-4 text-gray-700">{trend.summary}</p>
          <ShareButtons
            path={`/app/tendances/${trend.slug}`}
            title={trend.title}
            hashtags={trend.hashtags}
            downloadCardUrl={`/api/card/trend/${trend.slug}?download=1`}
          />
          <ReactionBar targetType="trend" targetId={trend.slug} initialCounts={reactions} />
        </div>
        <div className="px-4 pt-4 lg:px-0">
          <ContextCard points={trend.context} hashtags={trend.hashtags} />
        </div>
      </div>

      <div className="p-4 lg:col-span-7 lg:p-0">
        <h2 className="mb-4 text-lg font-bold">
          {videos.length} {videos.length > 1 ? 'vidéos' : 'vidéo'}
        </h2>
        <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
          {videos.map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      </div>
    </div>
  );
}
