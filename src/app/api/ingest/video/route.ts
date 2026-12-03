import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { isAuthorizedApiRequest } from '@/lib/auth';
import { upsertIngestedVideo } from '@/lib/data';
import { cleanCreatorName, cleanTitle, tiktokImageUrl } from '@/lib/format';
import type { Category, VideoStatus } from '@/types';

const VALID_CATEGORIES: Category[] = ['musique', 'humour', 'culture', 'societe', 'sport', 'religion'];
const VALID_STATUSES: VideoStatus[] = ['published', 'pending', 'rejected', 'hidden'];

export async function POST(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'JSON invalide.' }, { status: 400 });
  }

  const url = typeof body.url === 'string' ? body.url.trim() : '';
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const status = typeof body.status === 'string' ? body.status.trim() : undefined;
  const trendSlugs = Array.isArray(body.trendSlugs) ? body.trendSlugs.map(String) : undefined;
  const note = typeof body.note === 'string' ? body.note.trim() : undefined;
  const moderationScore = typeof body.moderationScore === 'number' ? body.moderationScore : undefined;
  const moderationReason = typeof body.moderationReason === 'string' ? body.moderationReason.trim() : undefined;
  // Only a request: the server publishes a new or pending YouTube video within its daily cap.
  const autoPublish = body.autoPublish === true;

  const title = cleanTitle(body.title);
  if (body.title !== undefined && !title) {
    return NextResponse.json({ error: 'Titre invalide (3 à 140 caractères, sans lien).' }, { status: 400 });
  }

  // Optional, sent by the TikTok collector: a cover outside TikTok's CDN is refused, never fetched.
  const thumbnailUrl = tiktokImageUrl(body.thumbnailUrl);
  if (body.thumbnailUrl !== undefined && !thumbnailUrl) {
    return NextResponse.json({ error: 'Miniature invalide (https, CDN TikTok uniquement).' }, { status: 400 });
  }
  const creatorName = cleanCreatorName(body.creatorName);
  if (body.creatorName !== undefined && !creatorName) {
    return NextResponse.json({ error: 'Nom de créateur invalide (1 à 80 caractères, sans lien).' }, { status: 400 });
  }

  if (!url || !VALID_CATEGORIES.includes(category as Category) || (status !== undefined && !VALID_STATUSES.includes(status as VideoStatus))) {
    return NextResponse.json({ error: 'Paramètres invalides.' }, { status: 400 });
  }

  try {
    const video = await upsertIngestedVideo({
      url,
      category: category as Category,
      trendSlugs,
      note,
      title,
      status: status as VideoStatus | undefined,
      moderationScore,
      moderationReason,
      thumbnailUrl,
      creatorName,
      autoPublish,
    });
    revalidatePath('/app');
    revalidatePath('/app/tendances');
    revalidatePath('/app/createurs');
    for (const slug of video.trendSlugs) {
      revalidatePath(`/app/tendances/${slug}`);
    }
    return NextResponse.json({ ok: true, video }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur ingestion.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
