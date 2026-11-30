import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import VideoCard from '@/components/VideoCard';
import { getCollection, getCollections, getVideosByIds } from '@/lib/data';

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  const collections = await getCollections();
  return collections.map((c) => ({ id: c.id }));
}

export default async function CollectionDetail({ params }: PageProps) {
  const { id } = await params;
  const collection = await getCollection(id);

  if (!collection) {
    notFound();
  }

  const videos = await getVideosByIds(collection.videoIds);

  return (
    <div className="max-w-md mx-auto min-h-screen bg-gray-50">
      {/* Header with image background */}
      <div className="relative h-48 w-full bg-gray-900">
        <Image
            src={collection.thumbnailUrl}
            alt={collection.title}
            fill
            priority
            sizes="(max-width: 448px) 100vw, 448px"
            className="object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-900 to-transparent"></div>
        <div className="absolute bottom-4 left-4 right-4 text-white">
            <Link href="/app/collections" className="text-xs text-gray-300 hover:text-white mb-2 block">
                &larr; Back to Collections
            </Link>
            <h1 className="text-2xl font-bold leading-tight mb-2">{collection.title}</h1>
            <p className="text-sm text-gray-300 line-clamp-2">{collection.description}</p>
        </div>
      </div>

      <div className="p-4 -mt-4 relative z-10 rounded-t-3xl bg-gray-50">
        <div className="flex items-center justify-between mb-6">
            <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                Curated by {collection.curatorName}
            </div>
            <div className="bg-red-100 text-red-600 text-xs font-bold px-2 py-1 rounded-md">
                {videos.length} Videos
            </div>
        </div>

        <div className="space-y-6">
            {videos.map((video) => (
                <VideoCard key={video.id} video={video} />
            ))}
        </div>
      </div>
    </div>
  );
}
