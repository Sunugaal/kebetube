import Link from 'next/link';

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 lg:px-6">
        <Link href="/" className="flex shrink-0 items-center space-x-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 text-white">
            <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24" aria-hidden>
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-gray-900">Kebetube</span>
        </Link>

        <form action="/app/recherche" method="get" role="search" className="hidden max-w-xl flex-1 sm:flex">
          <label htmlFor="header-search" className="sr-only">
            Rechercher sur Kebetube
          </label>
          <div className="flex w-full overflow-hidden rounded-full border border-gray-300 bg-gray-50 focus-within:border-red-600 focus-within:bg-white focus-within:ring-1 focus-within:ring-red-600">
            <input
              id="header-search"
              name="q"
              type="search"
              placeholder="Rechercher une tendance, un créateur, un #hashtag…"
              className="w-full bg-transparent px-4 py-1.5 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Rechercher"
              className="border-l border-gray-200 bg-gray-100 px-4 text-gray-600 transition-colors hover:bg-gray-200 hover:text-gray-900"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </div>
        </form>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Link
            href="/a-propos"
            className="hidden rounded-full px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 hover:text-gray-900 lg:inline-flex"
          >
            À propos
          </Link>
          <Link
            href="/app/proposer"
            className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-red-700"
          >
            + Proposer
          </Link>
          <Link href="/app/recherche" className="p-1 text-gray-500 hover:text-gray-900 sm:hidden" aria-label="Rechercher">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </Link>
        </div>
      </div>
    </header>
  );
}
