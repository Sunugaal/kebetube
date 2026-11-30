import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import ReactionCard from '@/components/ReactionCard';
import ContextBadge from '@/components/ContextBadge';
import VideoPlayer from '@/components/VideoPlayer';
import { getVideo, getVideos, getVideosByIds } from '@/lib/data';

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  const videos = await getVideos();
  return videos.map((v) => ({ id: v.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const video = await getVideo(id);
  return video ? { title: `${video.title} | Kebetube`, description: video.contextBullets[0] } : {};
}

export default async function VideoDetail({ params }: PageProps) {
  const { id } = await params;
  const video = await getVideo(id);

  if (!video) {
    notFound();
  }

  const relatedVideos = await getVideosByIds(video.relatedIds);

  return (
    <div className="max-w-md mx-auto bg-white min-h-[calc(100vh-8rem)]">
      <VideoPlayer title={video.title} thumbnailUrl={video.thumbnailUrl} embedId={video.embedId} />

      <div className="p-4">
        <div className="flex items-center space-x-2 mb-2">
            <ContextBadge label={video.contextLabel} />
            <span className="text-xs text-gray-500">• {video.views} views</span>
        </div>

        <h1 className="text-xl font-bold text-gray-900 leading-tight mb-2">
            {video.title}
        </h1>

        <div className="flex items-center justify-between mb-6 pb-6 border-b border-gray-100">
            <div className="flex items-center space-x-2">
                <div className="w-10 h-10 rounded-full bg-gray-200"></div>
                <div>
                    <div className="font-bold text-sm">{video.creatorName}</div>
                    <div className="text-xs text-gray-500">{video.publishedAt}</div>
                </div>
            </div>
            <span className="text-xs text-gray-500">{video.platform}</span>
        </div>

        {/* Cultural Context Card */}
        <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 mb-6">
            <div className="flex items-center space-x-2 mb-3">
                <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h3 className="font-bold text-amber-900">Cultural Context</h3>
            </div>
            <ul className="space-y-2">
                {video.contextBullets.map((bullet, idx) => (
                    <li key={idx} className="flex items-start space-x-2 text-sm text-amber-900/80">
                        <span className="mt-1.5 w-1.5 h-1.5 bg-amber-400 rounded-full flex-shrink-0"></span>
                        <span>{bullet}</span>
                    </li>
                ))}
            </ul>
        </div>

        {/* Reactions */}
        <div className="mb-8">
            <h3 className="font-bold text-gray-900 mb-3 flex items-center">
                <span>Reactions</span>
                <span className="ml-2 bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full">Top</span>
            </h3>
            <div className="space-y-2">
                {video.reactions.map((reaction, idx) => (
                    <ReactionCard key={idx} text={reaction} />
                ))}
            </div>
        </div>

        {/* Related */}
        <div>
            <h3 className="font-bold text-gray-900 mb-3">Watch Next</h3>
            <div className="grid grid-cols-2 gap-3">
                {relatedVideos.map((related) => (
                    <Link key={related.id} href={`/app/video/${related.id}`} className="block">
                        <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden relative mb-2">
                            <Image
                                src={related.thumbnailUrl}
                                alt={related.title}
                                fill
                                sizes="(max-width: 448px) 50vw, 220px"
                                className="object-cover"
                            />
                        </div>
                        <div className="text-xs font-bold line-clamp-2">{related.title}</div>
                        <div className="text-[10px] text-gray-500">{related.creatorName}</div>
                    </Link>
                ))}
            </div>
        </div>
      </div>
    </div>
  );
}
