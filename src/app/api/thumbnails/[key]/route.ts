import { NextResponse } from 'next/server';
import { getThumbnail, isStorageConfigured } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const SAFE_KEY = /^[A-Za-z0-9_.-]{3,120}$/;

export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!SAFE_KEY.test(key) || key.includes('..')) {
    return NextResponse.json({ error: 'Clé invalide' }, { status: 400 });
  }
  if (!isStorageConfigured()) {
    return NextResponse.json({ error: 'Stockage S3 non configuré' }, { status: 404 });
  }

  try {
    const obj = await getThumbnail(`thumbnails/${key}`);
    if (!obj) {
      return NextResponse.json({ error: 'Miniature introuvable' }, { status: 404 });
    }
    return new NextResponse(Buffer.from(obj.body), {
      status: 200,
      headers: {
        'Content-Type': obj.contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (err) {
    console.error('getThumbnail error:', err);
    return NextResponse.json({ error: 'Erreur stockage' }, { status: 500 });
  }
}
