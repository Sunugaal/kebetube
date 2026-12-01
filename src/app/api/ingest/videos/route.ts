import { NextRequest, NextResponse } from 'next/server';
import { isAuthorizedApiRequest } from '@/lib/auth';
import { getVideos } from '@/lib/data';

/** Published videos that have a platform link, for the weekly dead-link check (n8n). */
export async function GET(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }
  const videos = (await getVideos())
    .filter((v) => v.sourceId && v.url)
    .map(({ id, platform, url, title }) => ({ id, platform, url, title }));
  return NextResponse.json({ ok: true, videos });
}
