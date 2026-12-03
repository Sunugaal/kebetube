import { NextRequest, NextResponse } from 'next/server';
import { isAuthorizedApiRequest } from '@/lib/auth';
import { getAutoPublishedVideos } from '@/lib/data';

/** What the collection published without a curator in the last `hours` (default 24): daily digest. */
export async function GET(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }
  const asked = Number(req.nextUrl.searchParams.get('hours') ?? 24);
  const hours = Number.isInteger(asked) && asked >= 1 && asked <= 168 ? asked : 24;
  const videos = (await getAutoPublishedVideos(hours)).map(({ id, platform, url, title, creatorName, category, status }) => ({
    id,
    platform,
    url,
    title,
    creatorName,
    category,
    status,
    page: `/app/video/${id}`,
  }));
  return NextResponse.json({ ok: true, hours, count: videos.length, videos });
}
