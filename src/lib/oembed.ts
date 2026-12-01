import { oembedUrl, parseVideoUrl, videoIdFor, youtubeThumbnail, type Platform } from './embed';

export interface ResolvedOEmbedVideo {
  id: string;
  platform: Platform;
  sourceId: string;
  url: string;
  title: string;
  creatorName: string;
  creatorUrl?: string;
  rawThumbnailUrl: string;
}

interface OEmbedResponse {
  title?: string;
  author_name?: string;
  author_url?: string;
  thumbnail_url?: string;
}

export async function resolveVideoFromLink(inputUrl: string): Promise<ResolvedOEmbedVideo> {
  let parsed = parseVideoUrl(inputUrl);
  if (!parsed) {
    throw new Error('Lien non reconnu : seuls les liens vidéo YouTube et TikTok sont acceptés.');
  }

  if (!parsed.sourceId) {
    const redirectRes = await fetch(parsed.url, { redirect: 'follow' });
    parsed = parseVideoUrl(redirectRes.url);
    if (!parsed?.sourceId) {
      throw new Error('Impossible de résoudre ce lien court TikTok.');
    }
  }

  const { platform, sourceId, url } = parsed as { platform: Platform; sourceId: string; url: string };
  const res = await fetch(oembedUrl(platform, url));
  if (!res.ok) {
    throw new Error(`oEmbed a répondu ${res.status} : vidéo privée, supprimée ou non intégrable.`);
  }
  const meta = (await res.json()) as OEmbedResponse;
  if (!meta.title?.trim() || !meta.author_name?.trim()) {
    throw new Error('La plateforme n’a pas renvoyé de titre ni d’auteur pour cette vidéo.');
  }

  const rawThumbnailUrl =
    platform === 'youtube' ? youtubeThumbnail(sourceId) : meta.thumbnail_url?.trim() || '';
  if (!rawThumbnailUrl) {
    throw new Error('TikTok n’a pas fourni de miniature pour cette vidéo.');
  }

  return {
    id: videoIdFor(platform, sourceId),
    platform,
    sourceId,
    url,
    title: meta.title.trim(),
    creatorName: meta.author_name.trim(),
    creatorUrl: meta.author_url?.trim() || undefined,
    rawThumbnailUrl,
  };
}
