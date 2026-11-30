import { getTrend, getTrends } from '@/lib/data';
import { STATUS_LABELS } from '@/lib/format';
import { OG_SIZE, renderOgImage } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Tendance Kebetube';

export async function generateStaticParams() {
  return (await getTrends()).map((t) => ({ slug: t.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const trend = await getTrend((await params).slug);
  return renderOgImage({
    kicker: trend ? `Tendance · ${STATUS_LABELS[trend.status]}` : 'Tendance',
    title: trend?.title ?? 'Kebetube',
    footer: trend?.hashtags.join('  ') ?? 'Les tendances du Sénégal, avec le contexte',
  });
}
