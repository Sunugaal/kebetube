import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { isAuthorizedApiRequest } from '@/lib/auth';
import { updateVideoModeration } from '@/lib/data';
import type { VideoStatus } from '@/types';

const VALID_STATUSES: VideoStatus[] = ['published', 'pending', 'rejected', 'hidden'];

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }

  const { id } = await params;
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'JSON invalide.' }, { status: 400 });
  }

  const status = typeof body.status === 'string' ? body.status.trim() : undefined;
  if (status && !VALID_STATUSES.includes(status as VideoStatus)) {
    return NextResponse.json({ error: 'Statut invalide.' }, { status: 400 });
  }

  const updated = await updateVideoModeration(id, {
    status: status as VideoStatus | undefined,
    moderationScore: typeof body.moderationScore === 'number' ? body.moderationScore : undefined,
    moderationReason: typeof body.moderationReason === 'string' ? body.moderationReason.trim() : undefined,
    trendSlugs: Array.isArray(body.trendSlugs) ? body.trendSlugs.map(String) : undefined,
  });

  if (!updated) {
    return NextResponse.json({ error: 'Vidéo introuvable.' }, { status: 404 });
  }

  revalidatePath('/app');
  revalidatePath(`/app/video/${id}`);
  for (const slug of updated.trendSlugs) {
    revalidatePath(`/app/tendances/${slug}`);
  }
  return NextResponse.json({ ok: true, video: updated });
}
