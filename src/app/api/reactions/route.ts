import { NextRequest, NextResponse } from 'next/server';
import { getReactionCounts, setReaction } from '@/lib/data';
import { DEVICE_COOKIE_NAME, resolveDeviceIdentity } from '@/lib/device';
import type { ReactionKind } from '@/types';

const VALID_KINDS: ReactionKind[] = ['valide', 'polemique', 'deja_vu'];

export async function GET(req: NextRequest) {
  const targetType = req.nextUrl.searchParams.get('targetType');
  const targetId = req.nextUrl.searchParams.get('targetId')?.trim();
  if ((targetType !== 'trend' && targetType !== 'video') || !targetId) {
    return NextResponse.json({ error: 'Paramètres invalides.' }, { status: 400 });
  }

  const { deviceHash } = resolveDeviceIdentity(req);
  const counts = await getReactionCounts(targetType, targetId, deviceHash);
  return NextResponse.json(counts);
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide.' }, { status: 400 });
  }

  const targetType = body.targetType;
  const targetId = typeof body.targetId === 'string' ? body.targetId.trim() : '';
  const kind = body.kind;

  if ((targetType !== 'trend' && targetType !== 'video') || !targetId || !VALID_KINDS.includes(kind as ReactionKind)) {
    return NextResponse.json({ error: 'Paramètres invalides.' }, { status: 400 });
  }

  const { deviceHash, newCookieId } = resolveDeviceIdentity(req);
  const counts = await setReaction(targetType, targetId, kind as ReactionKind, deviceHash);

  const response = NextResponse.json(counts);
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
}
