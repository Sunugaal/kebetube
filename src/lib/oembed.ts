import {
  metaFromOEmbed,
  oembedUrl,
  parseVideoUrl,
  videoIdFor,
  youtubeThumbnail,
  type OEmbedResponse,
  type Platform,
} from './embed';

export interface ResolvedOEmbedVideo {
  id: string;
  platform: Platform;
  sourceId: string;
  url: string;
  title: string;
  creatorName: string;
  creatorUrl?: string;
  rawThumbnailUrl: string;
  /** TikTok answered without its fields: title and thumbnail are placeholders for the curator. */
  incomplete: boolean;
  /** The title is a placeholder: the platform gave none. */
  untitled: boolean;
}

/** Preview image drawn by Kebetube itself, used when TikTok gives no thumbnail. */
function generatedThumbnail(id: string): string {
  return `/app/video/${id}/opengraph-image`;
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
  const meta = metaFromOEmbed((await res.json()) as OEmbedResponse, url);
  const id = videoIdFor(platform, sourceId);
  const title = meta.title ?? (platform === 'tiktok' && meta.creatorName ? `Vidéo TikTok de ${meta.creatorName}` : null);
  if (!title || !meta.creatorName) {
    throw new Error('La plateforme n’a pas renvoyé de titre ni d’auteur pour cette vidéo.');
  }

  return {
    id,
    platform,
    sourceId,
    url,
    title,
    creatorName: meta.creatorName,
    creatorUrl: meta.creatorUrl ?? undefined,
    rawThumbnailUrl:
      platform === 'youtube' ? youtubeThumbnail(sourceId) : (meta.thumbnailUrl ?? generatedThumbnail(id)),
    incomplete: platform === 'tiktok' && (!meta.title || !meta.thumbnailUrl),
    untitled: !meta.title,
  };
}
