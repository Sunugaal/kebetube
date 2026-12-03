import { NextRequest, NextResponse } from 'next/server';
import { isAuthorizedApiRequest } from '@/lib/auth';
import { getDiscoveredChannels, recordDiscoveredChannels } from '@/lib/data';
import { cleanCreatorName } from '@/lib/format';
import type { Category } from '@/types';

const VALID_CATEGORIES: Category[] = ['musique', 'humour', 'culture', 'societe', 'sport', 'religion'];
const CHANNEL_ID = /^UC[\w-]{22}$/;
const MAX_CHANNELS = 50;

/** Channels the collection follows on top of its fixed list (charting in the last 30 days). */
export async function GET(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }
  return NextResponse.json({ ok: true, channels: await getDiscoveredChannels() });
}

/** `{ "channels": [{ channelId, name, category }] }`: chart channels of a run; answers with GET's list. */
export async function POST(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'JSON invalide.' }, { status: 400 });
  }
  const raw = Array.isArray(body.channels) ? body.channels : null;
  if (!raw || raw.length > MAX_CHANNELS) {
    return NextResponse.json({ error: `Liste de chaînes invalide (${MAX_CHANNELS} au plus).` }, { status: 400 });
  }
  const channels: { channelId: string; name: string; category: Category }[] = [];
  for (const item of raw) {
    const c = (item ?? {}) as Record<string, unknown>;
    const channelId = typeof c.channelId === 'string' ? c.channelId : '';
    const name = cleanCreatorName(c.name);
    const category = c.category as Category;
    // One bad entry is skipped, it does not cost the whole run.
    if (CHANNEL_ID.test(channelId) && name && VALID_CATEGORIES.includes(category)) {
      channels.push({ channelId, name, category });
    }
  }
  return NextResponse.json({ ok: true, recorded: channels.length, channels: await recordDiscoveredChannels(channels) });
}
