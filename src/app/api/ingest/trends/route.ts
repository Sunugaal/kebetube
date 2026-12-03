import { NextRequest, NextResponse } from 'next/server';
import { isAuthorizedApiRequest } from '@/lib/auth';
import { createAutoTrend, getTrendCandidates, TrendDraftError } from '@/lib/data';
import { parseTrendDraft } from '@/lib/trend-auto';

/** Subjects a model may turn into a trend (docs/prd-tendances-auto.md). */
export async function GET(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }
  const topics = (await getTrendCandidates()).map(({ id, words, sources, titles, sensitive }) => ({ id, words, sources, titles, sensitive }));
  return NextResponse.json({ ok: true, topics });
}

/** Publish a trend a model wrote from one of those subjects; the server checks it first. */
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
  const draft = parseTrendDraft(body);
  if (typeof draft === 'string') {
    return NextResponse.json({ error: `Brouillon invalide : ${draft}.` }, { status: 400 });
  }
  try {
    const result = await createAutoTrend(draft);
    return NextResponse.json({ ok: true, ...result, page: `/app/tendances/${result.slug}` }, { status: result.created ? 201 : 200 });
  } catch (err) {
    if (err instanceof TrendDraftError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('createAutoTrend failed:', err instanceof Error ? err.message : String(err));
    return NextResponse.json({ error: 'Erreur d’enregistrement.' }, { status: 500 });
  }
}
