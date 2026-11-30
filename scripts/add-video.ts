/**
 * Add a YouTube or TikTok video to the catalogue from its link.
 *
 *   npm run add-video -- <lien> --tendance <slug> --categorie <categorie> [--note "…"]
 *
 * Fills title, creator and thumbnail from the platform's free oEmbed endpoint (no API key),
 * appends the video to src/data/videos.json, and for TikTok saves the thumbnail locally
 * (TikTok thumbnail URLs are signed and expire). Commit the result to publish it.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { oembedUrl, parseVideoUrl, videoIdFor, youtubeThumbnail } from '../src/lib/embed.ts';

const CATEGORIES = ['musique', 'humour', 'culture', 'societe', 'sport', 'religion'];
const VIDEOS_FILE = new URL('../src/data/videos.json', import.meta.url);
const TRENDS_FILE = new URL('../src/data/trends.json', import.meta.url);

interface OEmbed {
  title?: string;
  author_name?: string;
  author_url?: string;
  thumbnail_url?: string;
}

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      tendance: { type: 'string', multiple: true, default: [] },
      categorie: { type: 'string' },
      note: { type: 'string' },
    },
  });

  const link = positionals[0];
  if (!link) fail('Usage : npm run add-video -- <lien> --tendance <slug> --categorie <categorie>');
  const category = values.categorie;
  if (!category || !CATEGORIES.includes(category)) fail(`--categorie requis, parmi : ${CATEGORIES.join(', ')}`);

  const trends: { slug: string }[] = JSON.parse(await readFile(TRENDS_FILE, 'utf8'));
  for (const slug of values.tendance) {
    if (!trends.some((t) => t.slug === slug)) fail(`Tendance inconnue : ${slug} (voir src/data/trends.json)`);
  }

  let parsed = parseVideoUrl(link);
  if (!parsed) fail('Lien non reconnu : seuls YouTube et TikTok sont acceptés.');

  // TikTok short links (vm.tiktok.com/…) redirect to the full URL that carries the video id.
  if (!parsed.sourceId) {
    const res = await fetch(parsed.url, { redirect: 'follow' });
    parsed = parseVideoUrl(res.url);
    if (!parsed?.sourceId) fail(`Impossible de résoudre le lien court (arrivé sur ${res.url}).`);
  }
  const { platform, sourceId, url } = parsed as { platform: 'youtube' | 'tiktok'; sourceId: string; url: string };

  const res = await fetch(oembedUrl(platform, url));
  if (!res.ok) fail(`oEmbed a répondu ${res.status} : vidéo privée, supprimée ou non intégrable ?`);
  const meta = (await res.json()) as OEmbed;
  if (!meta.title || !meta.author_name) fail('oEmbed a répondu sans titre ni auteur.');

  const id = videoIdFor(platform, sourceId);
  const videos: { id: string }[] = JSON.parse(await readFile(VIDEOS_FILE, 'utf8'));
  if (videos.some((v) => v.id === id)) fail(`Déjà dans le catalogue : ${id}`);

  let thumbnailUrl = platform === 'youtube' ? youtubeThumbnail(sourceId) : '';
  if (platform === 'tiktok') {
    if (!meta.thumbnail_url) fail('TikTok n’a pas fourni de miniature.');
    const img = await fetch(meta.thumbnail_url);
    if (!img.ok) fail(`Téléchargement de la miniature impossible (${img.status}).`);
    const file = `thumbnails/${id}.jpg`;
    await writeFile(new URL(`../public/${file}`, import.meta.url), Buffer.from(await img.arrayBuffer()));
    thumbnailUrl = `/${file}`;
  }

  const video = {
    id,
    platform,
    sourceId,
    url,
    title: meta.title.trim(),
    creatorName: meta.author_name.trim(),
    ...(meta.author_url ? { creatorUrl: meta.author_url } : {}),
    thumbnailUrl,
    category,
    trendSlugs: values.tendance,
    addedAt: new Date().toISOString(),
    ...(values.note ? { note: values.note } : {}),
  };

  videos.push(video);
  await writeFile(VIDEOS_FILE, JSON.stringify(videos, null, 2) + '\n');
  console.log(`✓ Ajoutée : « ${video.title} » (${video.creatorName}, ${platform}) → ${id}`);
  console.log('  Pense à committer src/data/videos.json' + (platform === 'tiktok' ? ' et public/thumbnails/.' : '.'));
}

main().catch((err) => fail(err instanceof Error ? err.message : String(err)));
