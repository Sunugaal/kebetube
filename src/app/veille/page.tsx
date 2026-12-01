import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import AppShell from '@/components/AppShell';
import CuratorLogin from '@/components/CuratorLogin';
import TikTokWatch from '@/components/TikTokWatch';
import accounts from '@/data/tiktok-accounts.json';
import { CURATOR_COOKIE, isCuratorPageEnabled, isValidSession } from '@/lib/curator';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Veille TikTok | Kebetube', robots: { index: false, follow: false } };

export default async function VeillePage() {
  if (!isCuratorPageEnabled()) notFound();
  const allowed = isValidSession((await cookies()).get(CURATOR_COOKIE)?.value);

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl p-4 lg:p-8">
        <h1 className="mb-1 text-2xl font-bold">Veille TikTok</h1>
        {allowed ? (
          <>
            <p className="mb-6 text-sm text-gray-600">
              Ouvre un compte pour voir ses dernières vidéos. Une vidéo t’intéresse ? Copie son lien puis{' '}
              <Link href="/app/proposer" className="font-bold text-red-600 underline">
                propose-la
              </Link>
              . TikTok n’est chargé que lorsque tu ouvres un compte.
            </p>
            <TikTokWatch accounts={accounts} />
          </>
        ) : (
          <CuratorLogin />
        )}
      </div>
    </AppShell>
  );
}
