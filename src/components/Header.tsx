import React from 'react';
import Link from 'next/link';

export default function Header() {
  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-100 shadow-sm">
      <div className="max-w-md mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center text-white">
            <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
               <path d="M8 5v14l11-7z" />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-gray-900">Kebetube</span>
        </Link>

        <div className="flex items-center space-x-4">
            <button className="text-gray-500 hover:text-gray-900">
                <span className="sr-only">Language</span>
                <div className="flex flex-col items-center leading-none text-xs font-bold border border-gray-300 rounded p-1">
                    <span>文A</span>
                    <span className="scale-[0.6]">FR/WO</span>
                </div>
            </button>
            <button className="text-gray-500 hover:text-gray-900">
                <span className="sr-only">Search</span>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
            </button>
        </div>
      </div>
    </header>
  );
}
