import Image from 'next/image';
import Link from 'next/link';
import PlatformBadge from '@/components/PlatformBadge';
import ContextBadge from '@/components/ContextBadge';
import RelativeTime from '@/components/RelativeTime';
import { CATEGORY_LABELS } from '@/lib/format';
import type { Video } from '@/types';

export default function VideoCard({ video }: { video: Video }) {
  return (
    <article className="mb-6 w-full">
      <Link href={`/app/video/${video.id}`} className="group block">
        <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-gray-100">
          <Image
            src={video.thumbnailUrl}
            alt=""
            fill
            unoptimized={video.thumbnailUrl.startsWith('/api/')}
            sizes="(max-width: 448px) 100vw, 416px"
            className="object-cover transition-transform group-hover:scale-105"
          />
          <PlatformBadge platform={video.platform} className="absolute bottom-2 left-2" />
        </div>
        <div className="mt-3">
          <div className="mb-1 flex items-center gap-2">
            <ContextBadge label={CATEGORY_LABELS[video.category]} />
            <span className="text-xs text-gray-500"><RelativeTime iso={video.addedAt} /></span>
          </div>
          <h3 className="mb-1 text-lg font-bold leading-tight text-gray-900">{video.title}</h3>
          <p className="text-sm text-gray-600">{video.creatorName}</p>
        </div>
      </Link>
    </article>
  );
}
