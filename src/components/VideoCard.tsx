import Image from 'next/image';
import Link from 'next/link';
import PlatformBadge from '@/components/PlatformBadge';
import ContextBadge from '@/components/ContextBadge';
import RelativeTime from '@/components/RelativeTime';
import { CATEGORY_LABELS } from '@/lib/format';
import type { Video } from '@/types';

export default function VideoCard({ video }: { video: Video }) {
  return (
    <article className="w-full">
      <Link href={`/app/video/${video.id}`} className="group block">
        <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-gray-100">
          <Image
            src={video.thumbnailUrl}
            alt=""
            fill
            unoptimized={video.thumbnailUrl.startsWith('/api/')}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform group-hover:scale-105"
          />
          <PlatformBadge platform={video.platform} className="absolute bottom-2 left-2" />
        </div>
        <div className="mt-3">
          <div className="mb-1 flex items-center gap-2">
            <ContextBadge label={CATEGORY_LABELS[video.category]} />
            <span className="text-xs text-gray-500"><RelativeTime iso={video.addedAt} /></span>
          </div>
          <h3 className="mb-1 line-clamp-2 text-base font-bold leading-snug text-gray-900 group-hover:text-red-600">
            {video.title}
          </h3>
          <p className="text-sm text-gray-600">{video.creatorName}</p>
        </div>
      </Link>
    </article>
  );
}
