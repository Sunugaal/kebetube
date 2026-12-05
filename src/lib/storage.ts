import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

declare global {
  var __kebetubeS3: S3Client | undefined;
}

function s3Config() {
  const endpoint = process.env.S3_ENDPOINT?.trim();
  const bucket = process.env.S3_BUCKET?.trim();
  const accessKeyId = process.env.S3_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY?.trim();
  const region = process.env.S3_REGION?.trim() || 'garage';
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return null;
  return { endpoint, bucket, accessKeyId, secretAccessKey, region };
}

export function isStorageConfigured(): boolean {
  return s3Config() !== null;
}

function getS3Client() {
  const cfg = s3Config();
  if (!cfg) throw new Error('S3 storage is not configured');
  if (!globalThis.__kebetubeS3) {
    globalThis.__kebetubeS3 = new S3Client({
      endpoint: cfg.endpoint,
      region: cfg.region,
      forcePathStyle: true,
      // SDK >= 3.729 adds CRC32 checksums to every request by default; Garage before v2 rejects them.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
      credentials: {
        accessKeyId: cfg.accessKeyId,
        secretAccessKey: cfg.secretAccessKey,
      },
    });
  }
  return { client: globalThis.__kebetubeS3, bucket: cfg.bucket };
}

export async function uploadThumbnail(key: string, body: Buffer, contentType: string): Promise<void> {
  const { client, bucket } = getS3Client();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: 'public, max-age=31536000, immutable',
    }),
  );
}

export async function getThumbnail(key: string): Promise<{ body: Uint8Array; contentType: string } | null> {
  const { client, bucket } = getS3Client();
  try {
    const res = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    if (!res.Body) return null;
    const body = await res.Body.transformToByteArray();
    return {
      body,
      contentType: res.ContentType || 'image/jpeg',
    };
  } catch (err: unknown) {
    const name = err && typeof err === 'object' && 'name' in err ? String((err as { name?: unknown }).name) : '';
    const status =
      err && typeof err === 'object' && '$metadata' in err
        ? (err as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode
        : undefined;
    if (name === 'NoSuchKey' || status === 404) return null;
    throw err;
  }
}

const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024;

export async function persistTikTokThumbnail(videoId: string, remoteUrl: string): Promise<string> {
  // Local path (generated preview image): nothing to download.
  if (remoteUrl.startsWith('/') || !isStorageConfigured()) {
    return remoteUrl;
  }
  // No redirect: a redirect could leave the TikTok CDN that the caller checked.
  const res = await fetch(remoteUrl, { redirect: 'error', signal: AbortSignal.timeout(15_000) });
  if (!res.ok) {
    throw new Error(`Impossible de télécharger la miniature TikTok (${res.status})`);
  }
  const contentType = res.headers.get('content-type') || 'image/jpeg';
  if (!contentType.startsWith('image/')) {
    throw new Error(`La miniature TikTok n’est pas une image (${contentType}).`);
  }
  if (Number(res.headers.get('content-length') ?? 0) > MAX_THUMBNAIL_BYTES) {
    throw new Error('Miniature TikTok trop lourde.');
  }
  const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
  const filename = `${videoId}.${ext}`;
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length > MAX_THUMBNAIL_BYTES) {
    throw new Error('Miniature TikTok trop lourde.');
  }
  await uploadThumbnail(`thumbnails/${filename}`, buffer, contentType);
  return `/api/thumbnails/${filename}`;
}
