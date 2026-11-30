import Link from 'next/link';
import Image from 'next/image';
import { Collection } from '@/types';

interface CollectionCardProps {
  collection: Collection;
}

export default function CollectionCard({ collection }: CollectionCardProps) {
  return (
    <Link href={`/app/collections/${collection.id}`} className="block group mb-4">
      <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-gray-200 mb-2">
        <Image
          src={collection.thumbnailUrl}
          alt={collection.title}
          fill
          sizes="(max-width: 448px) 50vw, 200px"
          className="object-cover transition-transform group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
        <div className="absolute bottom-3 left-3 right-3 text-white">
            <h3 className="font-bold leading-tight mb-1 shadow-black drop-shadow-md">{collection.title}</h3>
            <div className="text-xs opacity-90">{collection.videoIds.length} videos</div>
        </div>
      </div>
    </Link>
  );
}
