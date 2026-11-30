import CollectionCard from '@/components/CollectionCard';
import { getCollections } from '@/lib/data';

export default async function CollectionsPage() {
  const collections = await getCollections();

  return (
    <div className="mx-auto max-w-md p-4">
      <h1 className="mb-6 text-2xl font-bold">Curated Collections</h1>
      <div className="grid grid-cols-2 gap-4">
        {collections.map((collection) => (
          <CollectionCard key={collection.id} collection={collection} />
        ))}
      </div>
    </div>
  );
}
