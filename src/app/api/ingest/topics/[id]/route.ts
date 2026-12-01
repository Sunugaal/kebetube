import { NextRequest, NextResponse } from 'next/server';
import { isAuthorizedApiRequest } from '@/lib/auth';
import { setTopicStatus } from '@/lib/data';
import { TOPIC_STATUSES } from '@/lib/topics';
import type { TopicStatus } from '@/types';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }
  const { id } = await params;
  let status: unknown;
  try {
    status = ((await req.json()) as { status?: unknown } | null)?.status;
  } catch {
    return NextResponse.json({ error: 'JSON invalide.' }, { status: 400 });
  }
  if (!/^\d{1,9}$/.test(id) || !TOPIC_STATUSES.includes(status as TopicStatus)) {
    return NextResponse.json({ error: 'Paramètres invalides.' }, { status: 400 });
  }
  const topic = await setTopicStatus(Number(id), status as TopicStatus);
  if (!topic) {
    return NextResponse.json({ error: 'Sujet introuvable.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, topic });
}
