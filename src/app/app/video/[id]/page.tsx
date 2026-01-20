import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import videosData from '@/data/videos.json';
import ReactionCard from '@/components/ReactionCard';
import ContextBadge from '@/components/ContextBadge';
import { Video } from '@/types';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function VideoDetail({ params }: PageProps) {
  const { id } = await params;
  const video = (videosData as Video[]).find((v) => v.id === id);

  if (!video) {
    notFound();
  }

  // Find related videos
  const relatedVideos = (videosData as Video[]).filter(v => video.relatedIds.includes(v.id));

  return (
    <div className="max-w-md mx-auto bg-white min-h-[calc(100vh-8rem)]">
      {/* Video Player Placeholder */}
      <div className="aspect-video bg-black w-full relative group">
         {/* Fake Player UI */}
         <div className="absolute inset-0 flex items-center justify-center">
             <div className="w-16 h-16 bg-red-600/90 rounded-full flex items-center justify-center cursor-pointer group-hover:scale-110 transition-transform">
                <svg className="w-8 h-8 text-white fill-current" viewBox="0 0 24 24">
                   <path d="M8 5v14l11-7z" />
                </svg>
             </div>
         </div>
         <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
            <div className="text-white text-xs font-mono">00:00 / 12:45</div>
            <div className="h-1 bg-gray-600 mt-2 rounded-full overflow-hidden">
                <div className="h-full w-1/3 bg-red-600"></div>
            </div>
         </div>
      </div>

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
            <button className="px-4 py-2 bg-gray-900 text-white text-sm font-bold rounded-full">
                Subscribe
            </button>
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
