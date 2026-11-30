import FeedFilters from '@/components/FeedFilters';
import { CATEGORIES, getVideos } from '@/lib/data';

export default async function AppHome() {
  const videos = await getVideos();
  const categories = CATEGORIES.filter((c) => videos.some((v) => v.category === c.id));

  return (
    <div className="mx-auto max-w-md">
      <FeedFilters videos={videos} categories={categories} />
    </div>
  );
}
