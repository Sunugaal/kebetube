import { NextRequest, NextResponse } from 'next/server';
import { isAuthorizedApiRequest } from '@/lib/auth';
import { getConfirmedTopics, upsertConfirmedTopics } from '@/lib/data';
import { parseTopics, TOPIC_STATUSES } from '@/lib/topics';
import type { TopicStatus } from '@/types';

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
  const topics = parseTopics(body);
  if (!topics) {
    return NextResponse.json({ error: 'Paramètres invalides.' }, { status: 400 });
  }
  try {
    return NextResponse.json({ ok: true, ...(await upsertConfirmedTopics(topics)) });
  } catch (err) {
    console.error('upsertConfirmedTopics failed:', err instanceof Error ? err.message : String(err));
    return NextResponse.json({ error: 'Erreur d’enregistrement.' }, { status: 500 });
  }
}

/** Subjects waiting for a curator, most confirmed first: ?status=new&hours=24 */
export async function GET(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }
  const status = req.nextUrl.searchParams.get('status') ?? 'new';
  const hours = Number(req.nextUrl.searchParams.get('hours') ?? 24);
  if (!TOPIC_STATUSES.includes(status as TopicStatus) || !Number.isInteger(hours) || hours < 1 || hours > 720) {
    return NextResponse.json({ error: 'Paramètres invalides.' }, { status: 400 });
  }
  return NextResponse.json({ ok: true, topics: await getConfirmedTopics(status as TopicStatus, hours) });
}
