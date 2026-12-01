import Link from 'next/link';
import { STATUS_LABELS } from '@/lib/format';
import type { Trend } from '@/types';

const STATUS_COLORS = {
  montante: 'bg-green-100 text-green-800',
  'au-pic': 'bg-red-100 text-red-700',
  retombee: 'bg-gray-100 text-gray-600',
} as const;

export default function TrendCard({ trend, videoCount, compact = false }: { trend: Trend; videoCount: number; compact?: boolean }) {
  return (
    <Link
      href={`/app/tendances/${trend.slug}`}
      className={`block rounded-xl border border-gray-200 bg-white p-4 transition-shadow hover:shadow-md ${compact ? 'w-64 flex-shrink-0 md:w-auto' : ''}`}
    >
      <span className={`mb-2 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_COLORS[trend.status]}`}>
        {STATUS_LABELS[trend.status]}
      </span>
      <h3 className="mb-1 font-bold leading-tight text-gray-900">{trend.title}</h3>
      <p className={`mb-2 text-sm text-gray-600 ${compact ? 'line-clamp-2' : ''}`}>{trend.summary}</p>
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span className="truncate">{trend.hashtags.slice(0, 2).join(' ')}</span>
        <span className="ml-2 flex-shrink-0">{videoCount} {videoCount > 1 ? 'vidéos' : 'vidéo'}</span>
      </div>
    </Link>
  );
}
