import { NextRequest, NextResponse } from 'next/server';
import { isAuthorizedApiRequest } from '@/lib/auth';
import { getSignals, insertSignals } from '@/lib/data';
import { parseSignals, SIGNAL_MAX_AGE_HOURS } from '@/lib/signals';

/**
 * Pluggable inputs (docs/prd-collecte-x.md): any workflow sends posts that talk about a subject.
 * The collection reads them back (GET) and counts them in its confirmed subjects, under its rules.
 */
export async function POST(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON invalide.' }, { status: 400 });
  }
  const parsed = parseSignals(body, Date.now());
  if (!parsed) {
    return NextResponse.json({ error: 'Paramètres invalides (signals : 200 au plus).' }, { status: 400 });
  }
  try {
    const { created } = await insertSignals(parsed.signals);
    return NextResponse.json({ ok: true, created, skipped: parsed.skipped });
  } catch (err) {
    console.error('insertSignals failed:', err instanceof Error ? err.message : String(err));
    return NextResponse.json({ error: 'Erreur d’enregistrement.' }, { status: 500 });
  }
}

/** Signals of the last `hours` (default and maximum 48). */
export async function GET(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }
  const hours = Number(req.nextUrl.searchParams.get('hours') ?? SIGNAL_MAX_AGE_HOURS);
  if (!Number.isInteger(hours) || hours < 1 || hours > SIGNAL_MAX_AGE_HOURS) {
    return NextResponse.json({ error: 'Paramètres invalides.' }, { status: 400 });
  }
  return NextResponse.json({ ok: true, signals: await getSignals(hours) });
}
