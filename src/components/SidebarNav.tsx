'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
  {
    name: 'Accueil',
    href: '/',
    match: (p: string) => p === '/' || p === '/app',
    icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
  },
  {
    name: 'Tendances',
    href: '/app/tendances',
    match: (p: string) => p.startsWith('/app/tendances'),
    icon: 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6',
  },
  {
    name: 'Créateurs',
    href: '/app/createurs',
    match: (p: string) => p.startsWith('/app/createurs'),
    icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
  },
  {
    name: 'Recherche',
    href: '/app/recherche',
    match: (p: string) => p.startsWith('/app/recherche'),
    icon: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z',
  },
  {
    name: 'Proposer une vidéo',
    href: '/app/proposer',
    match: (p: string) => p.startsWith('/app/proposer'),
    icon: 'M12 4v16m8-8H4',
  },
];

export default function SidebarNav() {
  const pathname = usePathname() || '/';

  return (
    <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-56 shrink-0 flex-col justify-between border-r border-gray-100 bg-white p-3 md:flex lg:w-60">
      <nav aria-label="Navigation principale" className="space-y-1">
        {NAV_ITEMS.map((item) => {
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                active ? 'bg-red-50 font-bold text-red-600' : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <svg className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={active ? 2.4 : 2} d={item.icon} />
              </svg>
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-gray-100 px-3 pt-4 text-xs text-gray-500">
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          <Link href="/a-propos" className="hover:text-gray-900">
            À propos
          </Link>
          <Link href="/privacy" className="hover:text-gray-900">
            Confidentialité
          </Link>
          <Link href="/terms" className="hover:text-gray-900">
            Conditions
          </Link>
        </div>
        <div className="text-[11px] text-gray-400">Kebetube · Sénégal &amp; diaspora</div>
      </div>
    </aside>
  );
}
