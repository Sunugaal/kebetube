/**
 * Fill the missing channel ids of sources.json from their @handle (YouTube Data API, 1 unit each).
 *
 *   node --env-file=<file with YOUTUBE_API_KEY> scripts/collecte/resolve-channels.ts
 *
 * A channel is enabled only if the API knows its handle and its feed has a video from the last
 * 30 days; otherwise the id is kept and the channel stays disabled. Run collecte:n8n afterwards.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { setDefaultResultOrder } from 'node:dns';
import { parseYouTubeFeed } from './core.mjs';

interface Channel {
  name: string;
  handle: string;
  channelId: string | null;
  enabled: boolean;
}

// Keys are often restricted to an IPv4 address.
setDefaultResultOrder('ipv4first');

const FILE = new URL('./sources.json', import.meta.url);
const ACTIVE_DAYS = 30;
const key = process.env.YOUTUBE_API_KEY?.trim();
if (!key) {
  console.error('✗ YOUTUBE_API_KEY manquante.');
  process.exit(1);
}

const sources: { channels: Channel[] } = JSON.parse(await readFile(FILE, 'utf8'));

for (const channel of sources.channels.filter((c) => !c.channelId)) {
  const api = new URL('https://www.googleapis.com/youtube/v3/channels');
  api.search = new URLSearchParams({ part: 'id,snippet', forHandle: channel.handle }).toString();
  const res = await fetch(api, { headers: { 'x-goog-api-key': key }, signal: AbortSignal.timeout(20_000) });
  const body = (await res.json()) as {
    items?: { id: string; snippet: { title: string } }[];
    error?: { message?: string };
  };
  if (!res.ok) {
    console.error(`✗ API YouTube ${res.status} : ${(body.error?.message ?? '').replaceAll(key, '***')}`);
    process.exit(1);
  }
  const found = body.items?.[0];
  if (!found) {
    console.log(`- ${channel.name} (${channel.handle}) : introuvable`);
    continue;
  }
  channel.channelId = found.id;

  const feed = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${found.id}`, {
    signal: AbortSignal.timeout(20_000),
  });
  const latest = feed.ok ? parseYouTubeFeed(await feed.text()).map((v) => v.publishedAt ?? '').sort().at(-1) : undefined;
  channel.enabled = Boolean(latest && Date.now() - Date.parse(latest) < ACTIVE_DAYS * 86_400_000);
  console.log(
    `${channel.enabled ? '✓' : '-'} ${channel.name} → ${found.id} « ${found.snippet.title} », dernière vidéo ${latest?.slice(0, 10) ?? `inconnue (flux HTTP ${feed.status})`}`,
  );
}

await writeFile(FILE, JSON.stringify(sources, null, 2) + '\n');
