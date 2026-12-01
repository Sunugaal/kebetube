import type { Metadata } from 'next';
import SubmitVideoForm from '@/components/SubmitVideoForm';
import { TURNSTILE_ACTION, turnstileSiteKey } from '@/lib/turnstile';
import { getTrends } from '@/lib/data';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Proposer une vidéo | Kebetube' };

export default async function ProposerPage() {
  const trends = await getTrends();
  const siteKey = turnstileSiteKey(); // read at run time, not baked into the build

  return (
    <div className="mx-auto max-w-xl p-4 lg:p-8">
      <h1 className="mb-1 text-2xl font-bold">Proposer une vidéo</h1>
      <p className="mb-6 text-sm text-gray-600">
        Une vidéo YouTube ou TikTok fait parler au Sénégal ou dans la diaspora ? Partage le lien : les curateurs la
        vérifient avant publication.
      </p>
      <SubmitVideoForm trends={trends} turnstile={siteKey ? { siteKey, action: TURNSTILE_ACTION } : null} />
    </div>
  );
}
