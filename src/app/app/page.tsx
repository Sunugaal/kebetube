'use client';

import React, { useState } from 'react';
import VideoCard from '@/components/VideoCard';
import videosData from '@/data/videos.json';
import { Video } from '@/types';

const FILTERS = ['Today', '7 Days', 'Comedy', 'Music', 'Debate', 'Religion', 'Wolof Slang'];

export default function AppHome() {
  const [activeFilter, setActiveFilter] = useState('Today');

  // Simple mock filtering logic
  const filteredVideos = (videosData as Video[]).filter(video => {
    if (activeFilter === 'Today') return true; // Show all for "Today" as mock default
    if (activeFilter === '7 Days') return true;
    // Map filter to contextLabel or other fields if possible
    // For MVP, if it matches contextLabel loosely
    return video.contextLabel.toLowerCase().includes(activeFilter.toLowerCase()) ||
           video.title.toLowerCase().includes(activeFilter.toLowerCase());
  });

  // If filter returns empty, just show all to avoid empty state in MVP
  const displayVideos = filteredVideos.length > 0 ? filteredVideos : (videosData as Video[]);

  return (
    <div className="max-w-md mx-auto">
      {/* Filters */}
      <div className="sticky top-14 z-30 bg-white/95 backdrop-blur border-b border-gray-100 py-3 pl-4 overflow-x-auto no-scrollbar">
        <div className="flex space-x-2 pr-4 min-w-max">
            {FILTERS.map(filter => (
                <button
                    key={filter}
                    onClick={() => setActiveFilter(filter)}
                    className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                        activeFilter === filter
                        ? 'bg-red-600 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                >
                    {filter}
                </button>
            ))}
        </div>
      </div>

      {/* Feed */}
      <div className="p-4">
        {displayVideos.map((video) => (
            <VideoCard key={video.id} video={video} />
        ))}

        {/* Loading/End Sentinel */}
        <div className="py-8 text-center">
            <div className="inline-block w-8 h-8 border-4 border-red-200 border-t-red-600 rounded-full animate-spin"></div>
        </div>
      </div>
    </div>
  );
}
