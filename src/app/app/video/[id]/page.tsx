import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import ContextCard from '@/components/ContextCard';
import ContextBadge from '@/components/ContextBadge';
import ReactionBar from '@/components/ReactionBar';
import RelativeTime from '@/components/RelativeTime';
import PlatformBadge from '@/components/PlatformBadge';
import ShareButtons from '@/components/ShareButtons';
import VideoPlayer from '@/components/VideoPlayer';
import { getReactionCounts, getRelatedVideos, getTrendsBySlugs, getVideo } from '@/lib/data';
import { CATEGORY_LABELS, PLATFORM_LABELS } from '@/lib/format';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const video = await getVideo((await params).id);
  if (!video) return {};
  const [trend] = await getTrendsBySlugs(video.trendSlugs);
  const description = trend?.summary ?? `${video.creatorName} sur ${PLATFORM_LABELS[video.platform]}`;
  return {
    title: `${video.title} | Kebetube`,
    description,
    openGraph: { siteName: 'Kebetube', locale: 'fr_SN', title: video.title, description, type: 'video.other' },
    twitter: { card: 'summary_large_image', title: video.title, description },
  };
}

export default async function VideoPage({ params }: PageProps) {
  const { id } = await params;
  const video = await getVideo(id);
  if (!video) notFound();

  const [trends, related, reactions] = await Promise.all([
    getTrendsBySlugs(video.trendSlugs),
    getRelatedVideos(video),
    getReactionCounts('video', video.id),
  ]);
  const hashtags = [...new Set(trends.flatMap((t) => t.hashtags))];

  return (
    <div className="mx-auto max-w-6xl bg-white lg:grid lg:grid-cols-12 lg:gap-6 lg:bg-transparent lg:p-6">
      <div className="lg:col-span-8">
        <div className="overflow-hidden lg:rounded-2xl">
          <VideoPlayer platform={video.platform} title={video.title} thumbnailUrl={video.thumbnailUrl} sourceId={video.sourceId} />
        </div>

        <div className="bg-white p-4 lg:mt-4 lg:rounded-2xl lg:border lg:border-gray-100 lg:p-6">
          <div className="mb-2 flex items-center gap-2">
            <ContextBadge label={CATEGORY_LABELS[video.category]} />
            <PlatformBadge platform={video.platform} />
            <span className="text-xs text-gray-500"><RelativeTime iso={video.addedAt} prefix="ajoutée " /></span>
          </div>
          <h1 className="mb-1 text-xl font-bold leading-tight text-gray-900 lg:text-2xl">{video.title}</h1>
          <p className="mb-4 text-sm text-gray-600">
            {video.creatorUrl ? (
              <a href={video.creatorUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                {video.creatorName}
              </a>
            ) : (
              video.creatorName
            )}
            {video.url && (
              <>
                {' · '}
                <a href={video.url} target="_blank" rel="noopener noreferrer" className="text-red-600 hover:underline">
                  Voir sur {PLATFORM_LABELS[video.platform]}
                </a>
              </>
            )}
          </p>

          <div className="mb-4">
            <ShareButtons path={`/app/video/${video.id}`} title={video.title} hashtags={hashtags} />
            <ReactionBar targetType="video" targetId={video.id} initialCounts={reactions} allowReport />
          </div>

          {video.note && <p className="mb-4 text-sm text-gray-700">{video.note}</p>}

          {trends.map((trend) => (
            <div key={trend.slug}>
              <Link href={`/app/tendances/${trend.slug}`} className="mb-2 block text-sm font-bold text-red-600 hover:underline">
                Tendance : {trend.title} →
              </Link>
              <ContextCard points={trend.context} hashtags={trend.hashtags} />
            </div>
          ))}
        </div>
      </div>

      {related.length > 0 && (
        <aside className="bg-white p-4 lg:col-span-4 lg:rounded-2xl lg:border lg:border-gray-100 lg:p-5 lg:self-start">
          <h2 className="mb-3 font-bold text-gray-900">À voir aussi</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-4">
            {related.map((r) => (
              <Link key={r.id} href={`/app/video/${r.id}`} className="group block lg:flex lg:gap-3">
                <div className="relative mb-2 aspect-video overflow-hidden rounded-lg bg-gray-100 lg:mb-0 lg:w-40 lg:shrink-0">
                  <Image
                    src={r.thumbnailUrl}
                    alt=""
                    fill
                    unoptimized={r.thumbnailUrl.startsWith('/api/')}
                    sizes="(max-width: 1024px) 50vw, 160px"
                    className="object-cover transition-transform group-hover:scale-105"
                  />
                  <PlatformBadge platform={r.platform} className="absolute bottom-1 left-1" />
                </div>
                <div className="min-w-0">
                  <div className="line-clamp-2 text-xs font-bold leading-snug group-hover:text-red-600 lg:text-sm">{r.title}</div>
                  <div className="mt-1 text-[11px] text-gray-500 lg:text-xs">{r.creatorName}</div>
                </div>
              </Link>
            ))}
          </div>
        </aside>
      )}
    </div>
  );
}
