'use client';

import { useState } from 'react';
import VideoCard from '@/components/VideoCard';
import type { Category, Video } from '@/types';

interface FeedFiltersProps {
  videos: Video[];
  categories: { id: Category; label: string }[];
}

export default function FeedFilters({ videos, categories }: FeedFiltersProps) {
  const [active, setActive] = useState<Category | 'all'>('all');
  const filters = [{ id: 'all' as const, label: 'Tout' }, ...categories];
  const visible = active === 'all' ? videos : videos.filter((v) => v.category === active);

  return (
    <>
      <div className="no-scrollbar sticky top-14 z-30 overflow-x-auto border-b border-gray-100 bg-gray-50/95 py-3 pl-4 backdrop-blur lg:px-6">
        <div className="flex min-w-max space-x-2 pr-4 lg:pr-0" role="tablist" aria-label="Filtrer par catégorie">
          {filters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              role="tab"
              aria-selected={active === filter.id}
              onClick={() => setActive(filter.id)}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                active === filter.id ? 'bg-gray-900 text-white' : 'bg-white text-gray-700 hover:bg-gray-200'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>
      <div className="p-4 lg:p-6">
        {visible.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visible.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        ) : (
          <p className="py-12 text-center text-sm text-gray-500">Pas encore de vidéo dans cette catégorie.</p>
        )}
      </div>
    </>
  );
}
