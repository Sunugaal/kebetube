import { NextRequest, NextResponse } from 'next/server';
import {
  checkPassword,
  createSession,
  CURATOR_COOKIE,
  CURATOR_SESSION_DAYS,
  isCuratorPageEnabled,
  recordFailure,
  tooManyFailures,
} from '@/lib/curator';
import { hashIdentifier } from '@/lib/device';

export async function POST(req: NextRequest) {
  if (!isCuratorPageEnabled()) return NextResponse.json({ error: 'Introuvable.' }, { status: 404 });

  const client = hashIdentifier(`veille:${req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? ''}`);
  if (tooManyFailures(client)) {
    return NextResponse.json({ error: 'Trop d’essais. Réessaie dans 15 minutes.' }, { status: 429 });
  }

  let body: { password?: unknown } | null;
  try {
    body = (await req.json()) as { password?: unknown } | null;
  } catch {
    return NextResponse.json({ error: 'JSON invalide.' }, { status: 400 });
  }
  const session = checkPassword(body?.password) ? createSession() : null;
  if (!session) {
    recordFailure(client);
    return NextResponse.json({ error: 'Mot de passe incorrect.' }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(CURATOR_COOKIE, session, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: CURATOR_SESSION_DAYS * 86_400,
    path: '/',
  });
  return res;
}
