import { NextRequest, NextResponse } from 'next/server';
import { isAuthorizedApiRequest } from '@/lib/auth';
import { getIngestQueue } from '@/lib/data';

/** What the collection must know before proposing: videos already in the base, and the backlog. */
export async function GET(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }
  return NextResponse.json({ ok: true, ...(await getIngestQueue()) });
}
