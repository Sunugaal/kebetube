import type { Metadata } from 'next';
import SubmitVideoForm from '@/components/SubmitVideoForm';
import { findVideoLink } from '@/lib/embed';
import { TURNSTILE_ACTION, turnstileSiteKey } from '@/lib/turnstile';
import { getTrends } from '@/lib/data';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Proposer une vidéo | Kebetube' };

interface ProposerPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ProposerPage({ searchParams }: ProposerPageProps) {
  const query = await searchParams;
  const field = (name: string) => [query[name]].flat()[0];
  // Filled by the phone's share sheet (see manifest.ts) or by a link from another page.
  const sharedUrl = findVideoLink(field('url'), field('text'), field('title'));
  const sharedSomething = Boolean(field('url') || field('text') || field('title'));
  const trends = await getTrends();
  const siteKey = turnstileSiteKey(); // read at run time, not baked into the build

  return (
    <div className="mx-auto max-w-xl p-4 lg:p-8">
      <h1 className="mb-1 text-2xl font-bold">Proposer une vidéo</h1>
      <p className="mb-6 text-sm text-gray-600">
        Une vidéo YouTube ou TikTok fait parler au Sénégal ou dans la diaspora ? Partage le lien : les curateurs la
        vérifient avant publication.
      </p>
      {sharedSomething && !sharedUrl && (
        <p role="alert" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          Aucun lien YouTube ou TikTok dans ce partage. Colle le lien de la vidéo ci-dessous.
        </p>
      )}
      {/* key: a second share while the form is open must refill it. */}
      <SubmitVideoForm key={sharedUrl ?? ''} initialUrl={sharedUrl ?? ''} trends={trends} turnstile={siteKey ? { siteKey, action: TURNSTILE_ACTION } : null} />
    </div>
  );
}
