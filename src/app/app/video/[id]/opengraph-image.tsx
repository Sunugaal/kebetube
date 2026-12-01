import { getTrendsBySlugs, getVideo } from '@/lib/data';
import { PLATFORM_LABELS } from '@/lib/format';
import { OG_SIZE, renderOgImage } from '@/lib/og';

export const dynamic = 'force-dynamic';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Vidéo Kebetube';

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const video = await getVideo((await params).id);
  if (!video) return renderOgImage({ kicker: 'Vidéo', title: 'Kebetube', footer: '' });
  const [trend] = await getTrendsBySlugs(video.trendSlugs);
  return renderOgImage({
    kicker: trend ? `Tendance · ${trend.title}` : PLATFORM_LABELS[video.platform],
    title: video.title,
    footer: `${video.creatorName} · ${PLATFORM_LABELS[video.platform]}`,
  });
}
