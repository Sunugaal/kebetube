import { getTrend } from '@/lib/data';
import { CATEGORY_LABELS, STATUS_LABELS } from '@/lib/format';
import { renderStatusCard } from '@/lib/og';

export const dynamic = 'force-dynamic';

/**
 * Downloadable 1080x1920 vertical status card (WhatsApp Status / Instagram Stories).
 */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const trend = await getTrend(slug);
  if (!trend) {
    return new Response('Tendance introuvable', { status: 404 });
  }

  const download = new URL(req.url).searchParams.get('download') === '1';
  const img = renderStatusCard({
    slug: trend.slug,
    categoryLabel: CATEGORY_LABELS[trend.category],
    statusLabel: STATUS_LABELS[trend.status],
    title: trend.title,
    summary: trend.summary,
    context: trend.context,
    hashtags: trend.hashtags,
  });

  const bytes = await img.arrayBuffer();
  const headers: Record<string, string> = {
    'Content-Type': 'image/png',
    'Cache-Control': 'public, max-age=300',
  };
  if (download) {
    headers['Content-Disposition'] = `attachment; filename="kebetube-${trend.slug}.png"`;
  }
  return new Response(bytes, { status: 200, headers });
}
