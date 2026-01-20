import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Video } from '@/types';
import ContextBadge from './ContextBadge';

interface VideoCardProps {
  video: Video;
}

export default function VideoCard({ video }: VideoCardProps) {
  return (
    <div className="w-full bg-white mb-6">
      <Link href={`/app/video/${video.id}`} className="block group">
        <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-gray-100">
          <Image
            src={video.thumbnailUrl}
            alt={video.title}
            fill
            className="object-cover transition-transform group-hover:scale-105"
          />
          <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-1.5 py-0.5 rounded">
            12:45
          </div>
        </div>
      </Link>

      <div className="mt-3">
        <div className="flex items-center space-x-2 mb-1">
          <ContextBadge label={video.contextLabel} />
          <span className="text-xs text-gray-500">• Trending</span>
        </div>

        <h3 className="text-lg font-bold leading-tight text-gray-900 mb-2">
          <Link href={`/app/video/${video.id}`}>
            {video.title}
          </Link>
        </h3>

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-full bg-gray-200 overflow-hidden relative">
                 {/* Avatar Placeholder */}
                 <svg className="w-full h-full text-gray-400" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" />
                 </svg>
            </div>
            <div>
              <div className="flex items-center text-sm font-medium text-gray-900">
                {video.creatorName}
                <span className="ml-1 text-red-500">
                  <svg className="w-3 h-3 fill-current" viewBox="0 0 12 12">
                    <path d="M6 0a6 6 0 100 12A6 6 0 006 0zm-1.2 8.8L2.4 6.4l1.2-1.2 1.2 1.2 3.6-3.6 1.2 1.2-4.8 4.8z"/>
                  </svg>
                </span>
              </div>
              <div className="text-xs text-gray-500">
                {video.views} views • {video.publishedAt}
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2">
             <Link href={`/app/video/${video.id}`} className="px-3 py-1.5 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700 transition-colors">
                Watch
             </Link>
             <button className="p-1.5 text-gray-500 hover:bg-gray-100 rounded-full">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}
