import { NextRequest, NextResponse } from 'next/server';
import { submitVideo } from '@/lib/data';
import { DEVICE_COOKIE_NAME, resolveDeviceIdentity } from '@/lib/device';
import { cleanTitle } from '@/lib/format';
import { notifyN8n } from '@/lib/n8n';
import { verifyTurnstile } from '@/lib/turnstile';
import type { Category } from '@/types';

const VALID_CATEGORIES: Category[] = ['musique', 'humour', 'culture', 'societe', 'sport', 'religion'];

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide.' }, { status: 400 });
  }

  // Honeypot anti-spam field
  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    return NextResponse.json({ error: 'Requête rejetée.' }, { status: 400 });
  }

  const url = typeof body.url === 'string' ? body.url.trim() : '';
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const trendSlug = typeof body.trendSlug === 'string' ? body.trendSlug.trim() : undefined;
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 240) : undefined;

  if (!url) {
    return NextResponse.json({ error: 'Le lien vidéo est obligatoire.' }, { status: 400 });
  }
  if (!VALID_CATEGORIES.includes(category as Category)) {
    return NextResponse.json({ error: 'Catégorie invalide.' }, { status: 400 });
  }

  const title = cleanTitle(body.title);
  if (body.title && !title) {
    return NextResponse.json({ error: 'Titre invalide : 3 à 140 caractères, sans lien.' }, { status: 400 });
  }

  const human = await verifyTurnstile(body.turnstileToken);
  if (human === 'refused') {
    return NextResponse.json({ error: 'Vérification anti-robot échouée ou expirée. Réessaie.' }, { status: 403 });
  }
  if (human === 'unavailable') {
    return NextResponse.json({ error: 'Vérification anti-robot indisponible. Réessaie dans quelques minutes.' }, { status: 503 });
  }

  const { deviceHash, newCookieId } = resolveDeviceIdentity(req);

  try {
    const video = await submitVideo({
      url,
      category: category as Category,
      trendSlug: trendSlug || undefined,
      note: note || undefined,
      title,
      deviceHash,
    });

    await notifyN8n({
      event: 'submission.created',
      videoId: video.id,
      platform: video.platform,
      title: video.title,
      creatorName: video.creatorName,
      url: video.url,
      category: video.category,
      trendSlugs: video.trendSlugs,
      note: video.note,
    });

    const response = NextResponse.json(
      {
        ok: true,
        video: { id: video.id, title: video.title, status: video.status },
        message: 'Merci ! Ta vidéo a été enregistrée pour relecture avant publication.',
      },
      { status: 201 },
    );

    if (newCookieId) {
      response.cookies.set(DEVICE_COOKIE_NAME, newCookieId, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 24 * 365,
        path: '/',
      });
    }
    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Impossible d’enregistrer cette vidéo.';
    const status = message.includes('déjà') ? 409 : message.includes('Limite') ? 429 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
