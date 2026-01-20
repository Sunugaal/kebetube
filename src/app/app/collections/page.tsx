import React from 'react';
import collectionsData from '@/data/collections.json';
import CollectionCard from '@/components/CollectionCard';
import { Collection } from '@/types';

export default function CollectionsPage() {
  const collections = collectionsData as Collection[];

  return (
    <div className="max-w-md mx-auto p-4">
      <h1 className="text-2xl font-bold mb-6">Curated Collections</h1>
      <div className="grid grid-cols-2 gap-4">
        {collections.map((collection) => (
          <CollectionCard key={collection.id} collection={collection} />
        ))}
      </div>
    </div>
  );
}
