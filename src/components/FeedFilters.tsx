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
      <div className="no-scrollbar sticky top-14 z-30 overflow-x-auto border-b border-gray-100 bg-white/95 py-3 pl-4 backdrop-blur">
        <div className="flex min-w-max space-x-2 pr-4" role="tablist" aria-label="Filtrer par catégorie">
          {filters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              role="tab"
              aria-selected={active === filter.id}
              onClick={() => setActive(filter.id)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                active === filter.id ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>
      <div className="p-4">
        {visible.length > 0 ? (
          visible.map((video) => <VideoCard key={video.id} video={video} />)
        ) : (
          <p className="py-12 text-center text-sm text-gray-500">Pas encore de vidéo dans cette catégorie.</p>
        )}
      </div>
    </>
  );
}
