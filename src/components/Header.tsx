import Link from 'next/link';

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-gray-100 bg-white shadow-sm">
      <div className="mx-auto flex h-14 max-w-md items-center justify-between px-4">
        <Link href="/app" className="flex items-center space-x-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 text-white">
            <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24" aria-hidden>
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-gray-900">Kebetube</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/app/proposer"
            className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
          >
            + Proposer
          </Link>
          <Link href="/app/recherche" className="text-gray-500 hover:text-gray-900" aria-label="Rechercher">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </Link>
        </div>
      </div>
    </header>
  );
}
