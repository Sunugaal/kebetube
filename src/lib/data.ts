/**
 * Data access layer — the ONLY place that reads and writes content.
 *
 * When DATABASE_URL is configured (Phase 2 production), reads and writes use PostgreSQL
 * with automatic idempotent schema setup. Otherwise falls back to static JSON files
 * (used by unit tests and offline builds).
 */
import videosData from '@/data/videos.json';
import trendsData from '@/data/trends.json';
import type { PoolClient } from 'pg';
import { suggestTrend } from '@/lib/attach';
import { ensureSchema, getPool, isDatabaseConfigured } from '@/lib/db';
import { normalize, slugify } from '@/lib/format';
import { charterLevel, keywords } from '../../scripts/collecte/core.mjs';
import { resolveVideoFromLink } from '@/lib/oembed';
import { isStorageConfigured, persistTikTokThumbnail } from '@/lib/storage';
import type { TopicInput } from '@/lib/topics';
import { SIGNAL_MAX_AGE_HOURS, SIGNAL_RETENTION_DAYS, type SignalInput } from '@/lib/signals';
import {
  AUTO_TREND_DAILY_CAP,
  CANDIDATE_HOURS,
  TREND_MIN_SOURCES,
  draftCharterLevel,
  orderCandidates,
  judgingWords,
  SENSITIVE_DRAFT_DAILY_CAP,
  listedTrends,
  matchTrendForTopic,
  trendSlug,
  trendStatusFor,
  ungroundedFacts,
  ungroundedRoles,
  type TrendDraft,
} from '@/lib/trend-auto';
import type {
  Category,
  ConfirmedTopic,
  Creator,
  ReactionCounts,
  ReactionKind,
  TopicStatus,
  Trend,
  TrendStatus,
  Video,
  VideoStatus,
} from '@/types';

const staticVideos = videosData as Video[];
const staticTrends = trendsData as Trend[];

const byNewest = (a: Video, b: Video) => b.addedAt.localeCompare(a.addedAt);
const STATUS_ORDER: Record<TrendStatus, number> = { montante: 0, 'au-pic': 1, retombee: 2 };
const REPORT_AUTO_HIDE_THRESHOLD = 3;
const DAILY_SUBMISSION_LIMIT = 10;
const DEFAULT_HOURLY_SUBMISSIONS = 30;

function parseStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => String(v));
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed.map((v) => String(v));
    } catch {
      return trimmed.split('\n').map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
}

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

interface TrendRow {
  slug: string;
  title: string;
  summary: string;
  context: unknown;
  hashtags: unknown;
  status: TrendStatus;
  category: Category;
  started_at: Date | string;
  updated_at: Date | string;
  last_signal_at: Date | string | null;
}

interface VideoRow {
  id: string;
  platform: 'youtube' | 'tiktok';
  source_id: string | null;
  url: string | null;
  title: string;
  creator_name: string;
  creator_url: string | null;
  thumbnail_url: string;
  category: Category;
  trend_slugs: string[] | null;
  added_at: Date | string;
  note: string | null;
  status: VideoStatus;
}

function mapTrend(row: TrendRow): Trend {
  return {
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    context: parseStringArray(row.context),
    hashtags: parseStringArray(row.hashtags),
    status: row.status,
    category: row.category,
    startedAt: toIso(row.started_at),
    updatedAt: toIso(row.updated_at),
    lastSignalAt: toIso(row.last_signal_at ?? row.updated_at),
  };
}

const TREND_COLUMNS = 'slug, title, summary, context, hashtags, status, category, started_at, updated_at, last_signal_at';

function mapVideo(row: VideoRow): Video {
  return {
    id: row.id,
    platform: row.platform,
    ...(row.source_id ? { sourceId: row.source_id } : {}),
    ...(row.url ? { url: row.url } : {}),
    title: row.title,
    creatorName: row.creator_name,
    ...(row.creator_url ? { creatorUrl: row.creator_url } : {}),
    thumbnailUrl: row.thumbnail_url,
    category: row.category,
    trendSlugs: (row.trend_slugs ?? []).filter(Boolean),
    addedAt: toIso(row.added_at),
    ...(row.note ? { note: row.note } : {}),
    status: row.status,
  };
}

const VIDEO_SELECT = `
  SELECT v.id, v.platform, v.source_id, v.url, v.title, v.creator_name, v.creator_url,
         v.thumbnail_url, v.category, v.added_at, v.note, v.status,
         COALESCE(array_agg(vt.trend_slug) FILTER (WHERE vt.trend_slug IS NOT NULL), '{}') AS trend_slugs
  FROM videos v
  LEFT JOIN video_trends vt ON vt.video_id = v.id
`;

export async function getVideos(): Promise<Video[]> {
  if (!isDatabaseConfigured()) {
    return [...staticVideos].sort(byNewest);
  }
  await ensureSchema();
  const { rows } = await getPool().query<VideoRow>(
    `${VIDEO_SELECT} WHERE v.status = 'published' GROUP BY v.id ORDER BY v.added_at DESC`,
  );
  return rows.map(mapVideo);
}

export async function getVideo(id: string): Promise<Video | undefined> {
  if (!isDatabaseConfigured()) {
    return staticVideos.find((v) => v.id === id);
  }
  await ensureSchema();
  const { rows } = await getPool().query<VideoRow>(
    `${VIDEO_SELECT} WHERE v.id = $1 AND v.status = 'published' GROUP BY v.id`,
    [id],
  );
  return rows[0] ? mapVideo(rows[0]) : undefined;
}

/**
 * Published trends, live first (rising, then peaking), most recently updated first within a status.
 * By default only those a source spoke about in the last days (listedTrends); `all` keeps the old ones.
 */
export async function getTrends(options: { all?: boolean } = {}): Promise<Trend[]> {
  const list = isDatabaseConfigured()
    ? await (async () => {
        await ensureSchema();
        const { rows } = await getPool().query<TrendRow>(
          `SELECT ${TREND_COLUMNS} FROM trends WHERE published = TRUE`,
        );
        const all = rows.map(mapTrend);
        return options.all ? all : listedTrends(all, Date.now());
      })()
    : [...staticTrends];

  return list.sort(
    (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || b.updatedAt.localeCompare(a.updatedAt),
  );
}

export async function getTrend(slug: string): Promise<Trend | undefined> {
  if (!isDatabaseConfigured()) {
    return staticTrends.find((t) => t.slug === slug);
  }
  await ensureSchema();
  const { rows } = await getPool().query<TrendRow>(
    `SELECT ${TREND_COLUMNS}
     FROM trends WHERE slug = $1 AND published = TRUE`,
    [slug],
  );
  return rows[0] ? mapTrend(rows[0]) : undefined;
}

export async function getTrendsBySlugs(slugs: string[]): Promise<Trend[]> {
  if (slugs.length === 0) return [];
  if (!isDatabaseConfigured()) {
    return slugs.map((s) => staticTrends.find((t) => t.slug === s)).filter((t): t is Trend => Boolean(t));
  }
  await ensureSchema();
  const { rows } = await getPool().query<TrendRow>(
    `SELECT ${TREND_COLUMNS}
     FROM trends WHERE slug = ANY($1::text[]) AND published = TRUE`,
    [slugs],
  );
  const bySlug = new Map(rows.map((r) => [r.slug, mapTrend(r)]));
  return slugs.map((s) => bySlug.get(s)).filter((t): t is Trend => Boolean(t));
}

export async function getVideosForTrend(slug: string): Promise<Video[]> {
  if (!isDatabaseConfigured()) {
    return staticVideos.filter((v) => v.trendSlugs.includes(slug)).sort(byNewest);
  }
  await ensureSchema();
  const { rows } = await getPool().query<VideoRow>(
    `${VIDEO_SELECT}
     WHERE v.status = 'published'
       AND EXISTS (SELECT 1 FROM video_trends vt2 WHERE vt2.video_id = v.id AND vt2.trend_slug = $1)
     GROUP BY v.id
     ORDER BY v.added_at DESC`,
    [slug],
  );
  return rows.map(mapVideo);
}

/** Videos sharing a trend with `video`, then same category; never the video itself. */
export async function getRelatedVideos(video: Video, limit = 6): Promise<Video[]> {
  const all = await getVideos();
  const others = all.filter((v) => v.id !== video.id);
  const sameTrend = others.filter((v) => v.trendSlugs.some((s) => video.trendSlugs.includes(s)));
  const sameCategory = others.filter((v) => v.category === video.category && !sameTrend.includes(v));
  return [...sameTrend.sort(byNewest), ...sameCategory.sort(byNewest)].slice(0, limit);
}

export interface SearchResults {
  trends: Trend[];
  videos: Video[];
}

/**
 * Accent- and case-insensitive search over titles, creators, hashtags and context.
 * Every word of the query must match somewhere (AND), so "sabar dakar" narrows results.
 */
export async function search(query: string): Promise<SearchResults> {
  const words = normalize(query).replace(/[#@]/g, '').split(' ').filter(Boolean);
  if (words.length === 0) return { trends: [], videos: [] };
  const matches = (haystack: string) => {
    const h = normalize(haystack);
    return words.every((w) => h.includes(w));
  };

  const [allTrends, allVideos] = await Promise.all([getTrends({ all: true }), getVideos()]);
  const matchedTrends = allTrends.filter((t) =>
    matches([t.title, t.summary, ...t.context, ...t.hashtags].join(' ')),
  );
  const trendSlugs = new Set(matchedTrends.map((t) => t.slug));
  const matchedVideos = allVideos.filter(
    (v) => matches([v.title, v.creatorName, v.note ?? ''].join(' ')) || v.trendSlugs.some((s) => trendSlugs.has(s)),
  );
  return { trends: matchedTrends, videos: matchedVideos };
}

export async function getCreators(): Promise<Creator[]> {
  const videos = await getVideos();
  const byName = new Map<string, Creator>();
  for (const video of videos) {
    const existing = byName.get(video.creatorName);
    if (existing) {
      existing.videoCount += 1;
      if (!existing.platforms.includes(video.platform)) existing.platforms.push(video.platform);
    } else {
      byName.set(video.creatorName, {
        name: video.creatorName,
        slug: slugify(video.creatorName),
        videoCount: 1,
        platforms: [video.platform],
      });
    }
  }
  return [...byName.values()].sort((a, b) => b.videoCount - a.videoCount || a.name.localeCompare(b.name, 'fr'));
}

export async function logSearch(query: string, resultCount: number): Promise<void> {
  if (!isDatabaseConfigured() || !query.trim()) return;
  try {
    await ensureSchema();
    await getPool().query('INSERT INTO search_logs (query, result_count) VALUES ($1, $2)', [
      query.trim().slice(0, 200),
      resultCount,
    ]);
  } catch (err) {
    console.error('logSearch failed:', err instanceof Error ? err.message : String(err));
  }
}

/** All devices together: the per-device limit alone is bypassed by clearing a cookie. */
async function refuseWhenFlooded(db: Pick<PoolClient, 'query'>): Promise<void> {
  const configured = Number(process.env.SUBMISSIONS_PER_HOUR);
  const limit = Number.isInteger(configured) && configured > 0 ? configured : DEFAULT_HOURLY_SUBMISSIONS;
  const { rows } = await db.query<{ cnt: string }>(
    `SELECT COUNT(*) AS cnt FROM videos WHERE submitted_by_hash IS NOT NULL AND added_at > NOW() - INTERVAL '1 hour'`,
  );
  if (Number(rows[0]?.cnt ?? 0) >= limit) {
    throw new Error('Limite d’envois atteinte pour le moment : beaucoup de vidéos arrivent. Réessaie dans une heure.');
  }
}

export async function submitVideo(input: {
  url: string;
  category: Category;
  trendSlug?: string;
  note?: string;
  /** Used only when the platform gives no title. */
  title?: string;
  deviceHash: string;
}): Promise<Video> {
  if (!isDatabaseConfigured()) {
    throw new Error('Base de données non configurée.');
  }
  await ensureSchema();
  const pool = getPool();

  const { rows: countRows } = await pool.query<{ cnt: string }>(
    `SELECT COUNT(*) AS cnt FROM videos WHERE submitted_by_hash = $1 AND added_at > NOW() - INTERVAL '24 hours'`,
    [input.deviceHash],
  );
  if (Number(countRows[0]?.cnt ?? 0) >= DAILY_SUBMISSION_LIMIT) {
    throw new Error('Limite quotidienne d’envois atteinte. Réessaie demain.');
  }

  await refuseWhenFlooded(pool); // before calling the platform

  const resolved = await resolveVideoFromLink(input.url);

  const { rows: existing } = await pool.query<{ id: string; status: VideoStatus }>(
    'SELECT id, status FROM videos WHERE id = $1',
    [resolved.id],
  );
  if (existing.length > 0) {
    throw new Error('Cette vidéo a déjà été proposée ou publiée.');
  }

  const validTrends = input.trendSlug ? await getTrendsBySlugs([input.trendSlug]) : [];
  const thumbnailUrl =
    resolved.platform === 'tiktok'
      ? await persistTikTokThumbnail(resolved.id, resolved.rawThumbnailUrl)
      : resolved.rawThumbnailUrl;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Again under a lock: simultaneous submissions must not all pass the first check.
    await client.query("SELECT pg_advisory_xact_lock(hashtext('submissions'))");
    await refuseWhenFlooded(client);
    const { rows } = await client.query<VideoRow>(
      `INSERT INTO videos (id, platform, source_id, url, title, creator_name, creator_url, thumbnail_url, category, note, status, submitted_by_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'pending', $11)
       RETURNING *, '{}'::text[] AS trend_slugs`,
      [
        resolved.id,
        resolved.platform,
        resolved.sourceId,
        resolved.url,
        (resolved.untitled && input.title) || resolved.title,
        resolved.creatorName,
        resolved.creatorUrl ?? null,
        thumbnailUrl,
        input.category,
        input.note?.trim() || null,
        input.deviceHash,
      ],
    );
    for (const t of validTrends) {
      await client.query('INSERT INTO video_trends (video_id, trend_slug) VALUES ($1, $2) ON CONFLICT DO NOTHING', [
        resolved.id,
        t.slug,
      ]);
    }
    await client.query('COMMIT');
    return { ...mapVideo(rows[0]), trendSlugs: validTrends.map((t) => t.slug) };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/** Videos the collection may publish without a curator per day (Dakar day = UTC day). */
export const AUTO_PUBLISH_DAILY_CAP = 6;
/** A collected video nobody handled in this time is rejected, so the queue never stays full. */
export const PENDING_EXPIRY_HOURS = 72;

async function autoPublishedToday(): Promise<number> {
  const { rows } = await getPool().query<{ count: string }>(
    `SELECT COUNT(*) AS count FROM videos WHERE auto_published_at >= date_trunc('day', NOW(), 'UTC')`,
  );
  return Number(rows[0]?.count ?? 0);
}

/**
 * A curator already published a video of this TikTok creator by hand (an auto-published one does
 * not count): the collection may then publish the creator's next videos without waiting.
 */
export function tiktokHandleFromUrl(url: string): string | null {
  const handle = url.match(/^https:\/\/www\.tiktok\.com\/@([^/?#]+)\/video\//)?.[1]?.toLowerCase();
  return handle && /^[a-z0-9._]{1,30}$/.test(handle) ? handle : null;
}

async function isValidatedTikTokCreator(handle: string): Promise<boolean> {
  const { rows } = await getPool().query(
    `SELECT 1 FROM videos
      WHERE platform = 'tiktok' AND status = 'published' AND auto_published_at IS NULL
        AND lower(creator_url) = $1
      LIMIT 1`,
    [`https://www.tiktok.com/@${handle}`],
  );
  return rows.length > 0;
}

/** Published by the collection in the last `hours`, newest first: the curators' daily digest. */
export async function getAutoPublishedVideos(hours: number): Promise<Video[]> {
  if (!isDatabaseConfigured()) return [];
  await ensureSchema();
  const { rows } = await getPool().query<VideoRow>(
    `${VIDEO_SELECT} WHERE v.auto_published_at > NOW() - make_interval(hours => $1) GROUP BY v.id ORDER BY v.auto_published_at DESC`,
    [hours],
  );
  return rows.map(mapVideo);
}

/**
 * Without an explicit `status` (automatic collection), a new video is created as pending and a known
 * one keeps the status and category a curator gave it: collecting it again must never unpublish it.
 */
export async function upsertIngestedVideo(input: {
  url: string;
  category: Category;
  trendSlugs?: string[];
  note?: string;
  /** Written by a curator: wins over the platform's title. */
  title?: string;
  status?: VideoStatus;
  moderationScore?: number;
  moderationReason?: string;
  /** TikTok cover read by a collector (signed CDN URL, already checked by the route); stored in S3. */
  thumbnailUrl?: string;
  /** Creator display name read by a collector; used only when the platform gave none. */
  creatorName?: string;
  /**
   * Asked by the collection: published within the daily cap if the video is YouTube, or TikTok from
   * a creator a curator already validated; else pending.
   */
  autoPublish?: boolean;
}): Promise<Video> {
  if (!isDatabaseConfigured()) {
    throw new Error('Base de données non configurée.');
  }
  await ensureSchema();
  const resolved = await resolveVideoFromLink(input.url);
  let thumbnailUrl =
    resolved.platform === 'tiktok'
      ? await persistTikTokThumbnail(resolved.id, resolved.rawThumbnailUrl)
      : resolved.rawThumbnailUrl;
  // TikTok gave no cover (generated image): take the collector's one, if it can be stored for good.
  let storedCover = false;
  if (resolved.platform === 'tiktok' && thumbnailUrl.startsWith('/app/') && input.thumbnailUrl && isStorageConfigured()) {
    try {
      thumbnailUrl = await persistTikTokThumbnail(resolved.id, input.thumbnailUrl);
      storedCover = true;
    } catch (err) {
      console.error('Miniature TikTok du collecteur ignorée :', err instanceof Error ? err.message : err);
    }
  }
  // oEmbed only gave the "@handle" read from the URL.
  const useCreator = resolved.platform === 'tiktok' && Boolean(input.creatorName) && resolved.creatorName.startsWith('@');
  const creatorName = useCreator ? (input.creatorName as string) : resolved.creatorName;

  const pool = getPool();
  // TikTok only for a creator already validated by hand. TikTok's oEmbed no longer names the author
  // (iframe only, checked 3 Dec 2026), so the handle comes from the link: acceptable here only because
  // this route needs the API key and the collector copies the link Apify read from TikTok.
  const tiktokHandle = resolved.platform === 'tiktok' ? tiktokHandleFromUrl(resolved.url) : null;
  const trustedSource =
    resolved.platform === 'youtube' || (tiktokHandle !== null && (await isValidatedTikTokCreator(tiktokHandle)));
  // Charter V2: a sensitive or forbidden title always waits for a curator, whatever the collector asks.
  const freeSubject = charterLevel(input.title ?? resolved.title) === 'libre';
  const autoPublish =
    Boolean(input.autoPublish) &&
    !input.status &&
    trustedSource &&
    freeSubject &&
    (await autoPublishedToday()) < AUTO_PUBLISH_DAILY_CAP;
  const validTrends = input.trendSlugs?.length ? await getTrendsBySlugs(input.trendSlugs) : [];
  // A suggestion a curator checks on a pending video; linked straight away on an auto-published one
  // (decided 3 Dec 2026, docs/prd-tendances-auto.md): two significant words in common, no tie.
  const suggested =
    input.status || input.trendSlugs ? null : suggestTrend(input.title ?? resolved.title, await getTrends({ all: true }));
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query<VideoRow & { created: boolean }>(
      `INSERT INTO videos (id, platform, source_id, url, title, creator_name, creator_url, thumbnail_url, category, note, status, moderation_score, moderation_reason, auto_published_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, COALESCE($11::text, CASE WHEN $18 THEN 'published' ELSE 'pending' END), $12, $13,
               CASE WHEN $18 THEN NOW() END)
       ON CONFLICT (id) DO UPDATE SET
         title = CASE WHEN $14 AND NOT $15 THEN videos.title ELSE EXCLUDED.title END,
         -- A collector only replaces placeholders ("@handle", generated image), never a curator's choice.
         creator_name = CASE WHEN $14 AND NOT ($17 AND videos.creator_name LIKE '@%') THEN videos.creator_name ELSE EXCLUDED.creator_name END,
         creator_url = COALESCE(EXCLUDED.creator_url, videos.creator_url),
         thumbnail_url = CASE WHEN $14 AND NOT ($16 AND videos.thumbnail_url LIKE '/app/%') THEN videos.thumbnail_url ELSE EXCLUDED.thumbnail_url END,
         category = CASE WHEN $11::text IS NULL THEN videos.category ELSE EXCLUDED.category END,
         note = COALESCE(EXCLUDED.note, videos.note),
         -- Auto-publication only promotes a video still pending: never one a curator rejected or hid.
         status = COALESCE($11::text, CASE WHEN $18 AND videos.status = 'pending' THEN 'published' ELSE videos.status END),
         auto_published_at = CASE WHEN $11::text IS NULL AND $18 AND videos.status = 'pending' THEN NOW() ELSE videos.auto_published_at END,
         moderation_score = COALESCE($12, videos.moderation_score),
         moderation_reason = CASE WHEN $11::text IS NULL THEN COALESCE(videos.moderation_reason, $13) ELSE COALESCE($13, videos.moderation_reason) END
       RETURNING *, (xmax = 0) AS created, '{}'::text[] AS trend_slugs`,
      [
        resolved.id,
        resolved.platform,
        resolved.sourceId,
        resolved.url,
        input.title ?? resolved.title,
        creatorName,
        resolved.creatorUrl ?? null,
        thumbnailUrl,
        input.category,
        input.note?.trim() || null,
        input.status ?? null,
        input.moderationScore ?? null,
        input.moderationReason ?? null,
        resolved.incomplete,
        input.title !== undefined,
        storedCover,
        useCreator,
        autoPublish,
      ],
    );
    // On creation only: a link a curator removed must not come back with the next collection.
    const slugs = [...validTrends.map((t) => t.slug), ...(suggested && rows[0].created ? [suggested] : [])];
    for (const slug of slugs) {
      const link = await client.query(
        'INSERT INTO video_trends (video_id, trend_slug) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [resolved.id, slug],
      );
      // A new video on the subject keeps the trend alive.
      if (link.rowCount) await client.query('UPDATE trends SET last_signal_at = NOW() WHERE slug = $1', [slug]);
    }
    await client.query('COMMIT');
    return { ...mapVideo(rows[0]), trendSlugs: slugs };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function updateVideoModeration(
  videoId: string,
  patch: {
    status?: VideoStatus;
    moderationScore?: number;
    moderationReason?: string;
    trendSlugs?: string[];
  },
): Promise<Video | null> {
  if (!isDatabaseConfigured()) throw new Error('Base de données non configurée.');
  await ensureSchema();
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query<VideoRow>(
      `UPDATE videos SET
         status = COALESCE($2, status),
         moderation_score = COALESCE($3, moderation_score),
         moderation_reason = COALESCE($4, moderation_reason)
       WHERE id = $1
       RETURNING *, '{}'::text[] AS trend_slugs`,
      [videoId, patch.status ?? null, patch.moderationScore ?? null, patch.moderationReason ?? null],
    );
    if (rows.length === 0) {
      await client.query('ROLLBACK');
      return null;
    }
    if (patch.trendSlugs) {
      const validTrends = await getTrendsBySlugs(patch.trendSlugs);
      for (const t of validTrends) {
        await client.query('INSERT INTO video_trends (video_id, trend_slug) VALUES ($1, $2) ON CONFLICT DO NOTHING', [
          videoId,
          t.slug,
        ]);
      }
    }
    await client.query('COMMIT');
    const { rows: fullRows } = await pool.query<VideoRow>(
      `${VIDEO_SELECT} WHERE v.id = $1 GROUP BY v.id`,
      [videoId],
    );
    return fullRows[0] ? mapVideo(fullRows[0]) : mapVideo(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function getReactionCounts(
  targetType: 'trend' | 'video',
  targetId: string,
  deviceHash?: string,
): Promise<ReactionCounts> {
  const empty: ReactionCounts = { valide: 0, polemique: 0, deja_vu: 0, userReaction: null };
  if (!isDatabaseConfigured()) return empty;
  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query<{ kind: ReactionKind; cnt: string }>(
    `SELECT kind, COUNT(*) AS cnt FROM reactions WHERE target_type = $1 AND target_id = $2 GROUP BY kind`,
    [targetType, targetId],
  );
  for (const r of rows) {
    empty[r.kind] = Number(r.cnt);
  }
  if (deviceHash) {
    const { rows: userRows } = await pool.query<{ kind: ReactionKind }>(
      `SELECT kind FROM reactions WHERE target_type = $1 AND target_id = $2 AND device_hash = $3`,
      [targetType, targetId, deviceHash],
    );
    empty.userReaction = userRows[0]?.kind ?? null;
  }
  return empty;
}

export async function setReaction(
  targetType: 'trend' | 'video',
  targetId: string,
  kind: ReactionKind,
  deviceHash: string,
): Promise<ReactionCounts> {
  if (!isDatabaseConfigured()) {
    throw new Error('Base de données non configurée.');
  }
  await ensureSchema();
  await getPool().query(
    `INSERT INTO reactions (target_type, target_id, kind, device_hash)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (target_type, target_id, device_hash) DO UPDATE SET kind = EXCLUDED.kind, created_at = NOW()`,
    [targetType, targetId, kind, deviceHash],
  );
  return getReactionCounts(targetType, targetId, deviceHash);
}

export async function addReport(
  targetType: 'trend' | 'video',
  targetId: string,
  reason: string,
  deviceHash: string,
): Promise<{ reportCount: number; hidden: boolean }> {
  if (!isDatabaseConfigured()) {
    throw new Error('Base de données non configurée.');
  }
  await ensureSchema();
  const pool = getPool();
  await pool.query(
    `INSERT INTO reports (target_type, target_id, reason, device_hash)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (target_type, target_id, device_hash) DO UPDATE SET reason = EXCLUDED.reason`,
    [targetType, targetId, reason.trim().slice(0, 300), deviceHash],
  );
  const { rows } = await pool.query<{ cnt: string }>(
    `SELECT COUNT(*) AS cnt FROM reports WHERE target_type = $1 AND target_id = $2`,
    [targetType, targetId],
  );
  const reportCount = Number(rows[0]?.cnt ?? 0);
  let hidden = false;
  if (targetType === 'video' && reportCount >= REPORT_AUTO_HIDE_THRESHOLD) {
    await pool.query(`UPDATE videos SET status = 'hidden' WHERE id = $1 AND status = 'published'`, [targetId]);
    hidden = true;
  }
  return { reportCount, hidden };
}

const TOPIC_MERGE_DAYS = 7;

interface TopicRow {
  id: number;
  title: string;
  words: unknown;
  sources: unknown;
  titles: unknown;
  status: TopicStatus;
  first_seen_at: Date | string;
  last_seen_at: Date | string;
}

function mapTopic(row: TopicRow): ConfirmedTopic {
  return {
    id: row.id,
    title: row.title,
    words: parseStringArray(row.words),
    sources: parseStringArray(row.sources),
    titles: parseStringArray(row.titles),
    status: row.status,
    firstSeenAt: toIso(row.first_seen_at),
    lastSeenAt: toIso(row.last_seen_at),
  };
}

const union = (a: string[], b: string[], max: number) => [...new Set([...a, ...b])].slice(0, max);

/**
 * Store the subjects found by one collection. A subject seen in the last days (same words, or a
 * title in common) is completed instead of duplicated, and keeps the curator's status.
 */
export async function upsertConfirmedTopics(
  topics: TopicInput[],
): Promise<{ created: number; updated: number; signalled: number; statusChanged: number }> {
  if (!isDatabaseConfigured()) throw new Error('Base de données non configurée.');
  await ensureSchema();
  const trends = await getTrends({ all: true });
  const client = await getPool().connect();
  let created = 0;
  let updated = 0;
  let signalled = 0;
  try {
    await client.query('BEGIN');
    // Two collections at once must not create the same subject twice.
    await client.query("SELECT pg_advisory_xact_lock(hashtext('confirmed_topics'))");
    for (const topic of topics) {
      const words = [...topic.words].sort();
      const { rows } = await client.query<TopicRow>(
        `SELECT * FROM confirmed_topics
         WHERE last_seen_at > NOW() - make_interval(days => $3)
           AND (words = $1::jsonb OR titles ?| $2::text[])
         ORDER BY last_seen_at DESC, id LIMIT 1`,
        [JSON.stringify(words), topic.titles, TOPIC_MERGE_DAYS],
      );
      const known = rows[0] ? mapTopic(rows[0]) : null;
      // A subject an existing trend already covers keeps it alive (status) and is not drafted again.
      const trendSlug = matchTrendForTopic(topic, trends);
      if (trendSlug) {
        await client.query('UPDATE trends SET last_signal_at = NOW() WHERE slug = $1', [trendSlug]);
        signalled += 1;
      }
      if (known) {
        await client.query(
          `UPDATE confirmed_topics SET sources = $2::jsonb, titles = $3::jsonb, last_seen_at = NOW() WHERE id = $1`,
          [
            known.id,
            JSON.stringify(union(known.sources, topic.sources, 30)),
            JSON.stringify(union(topic.titles, known.titles, 30)),
          ],
        );
        updated += 1;
        if (trendSlug && known.status === 'new') {
          await client.query(`UPDATE confirmed_topics SET status = 'used' WHERE id = $1`, [known.id]);
        }
      } else {
        await client.query(
          `INSERT INTO confirmed_topics (title, words, sources, titles, status) VALUES ($1, $2::jsonb, $3::jsonb, $4::jsonb, $5)`,
          [topic.titles[0], JSON.stringify(words), JSON.stringify(topic.sources), JSON.stringify(topic.titles), trendSlug ? 'used' : 'new'],
        );
        created += 1;
      }
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
  // Each collection (twice a day) moves the statuses along.
  const statusChanged = await refreshTrendStatuses();
  return { created, updated, signalled, statusChanged };
}

/** Rewrite the status of every published trend from its dates (trendStatusFor). Returns the changes. */
export async function refreshTrendStatuses(now = Date.now()): Promise<number> {
  if (!isDatabaseConfigured()) return 0;
  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query<{ slug: string; status: TrendStatus; started_at: Date; signal: Date }>(
    `SELECT slug, status, started_at, COALESCE(last_signal_at, updated_at) AS signal FROM trends WHERE published`,
  );
  let changed = 0;
  for (const row of rows) {
    const status = trendStatusFor(toIso(row.started_at), toIso(row.signal), now);
    if (status !== row.status) {
      await pool.query('UPDATE trends SET status = $2 WHERE slug = $1', [row.slug, status]);
      changed += 1;
    }
  }
  return changed;
}

/** Subjects confirmed by enough sources, recent, still new: the ones a model may turn into a trend. */
export async function getTrendCandidates(): Promise<(ConfirmedTopic & { sensitive: boolean })[]> {
  if (!isDatabaseConfigured()) return [];
  await ensureSchema();
  const { rows } = await getPool().query<TopicRow>(
    `SELECT * FROM confirmed_topics
     WHERE status = 'new' AND jsonb_array_length(sources) >= $1 AND last_seen_at > NOW() - make_interval(hours => $2)
     ORDER BY jsonb_array_length(sources) DESC, last_seen_at DESC LIMIT 20`,
    [TREND_MIN_SOURCES, CANDIDATE_HOURS],
  );
  const trends = await getTrends({ all: true });
  return orderCandidates(rows.map(mapTopic).filter((t) => !matchTrendForTopic(t, trends)));
}

export class TrendDraftError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/**
 * Publish a trend written by a model from a confirmed subject. Refused (TrendDraftError) when the
 * subject is gone or already handled, the daily cap is reached, the charter forbids it, or the draft
 * names a person, place or figure no source title contains. A sensitive subject (charter V2) is saved
 * unpublished for a curator, and refused if the draft judges instead of describing. A subject an existing trend covers only
 * refreshes that trend. Recent published videos matching the new trend are linked to it.
 */
export async function createAutoTrend(
  draft: TrendDraft,
): Promise<{ slug: string; created: boolean; linked: number; sensitive: boolean }> {
  if (!isDatabaseConfigured()) throw new Error('Base de données non configurée.');
  await ensureSchema();
  const pool = getPool();
  const trends = await getTrends({ all: true });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT pg_advisory_xact_lock(hashtext('auto_trends'))");
    const { rows: topicRows } = await client.query<TopicRow>('SELECT * FROM confirmed_topics WHERE id = $1 FOR UPDATE', [
      draft.topicId,
    ]);
    const topic = topicRows[0] ? mapTopic(topicRows[0]) : null;
    if (!topic) throw new TrendDraftError('Sujet introuvable.', 404);
    if (topic.status !== 'new') throw new TrendDraftError(`Sujet déjà traité (${topic.status}).`, 409);
    const level = draftCharterLevel(draft, topic.titles);
    if (level === 'interdit') {
      await client.query(`UPDATE confirmed_topics SET status = 'ignored' WHERE id = $1`, [topic.id]);
      await client.query('COMMIT');
      throw new TrendDraftError('Sujet hors charte : ignoré.', 422);
    }
    // Names and figures, then who holds which office ("le président Ousmane Sonko").
    const unknown = [...ungroundedFacts(draft, topic.titles), ...ungroundedRoles(draft, topic.titles).map((r) => `${r} (fonction)`)];
    if (unknown.length > 0) throw new TrendDraftError(`Absent des sources : ${unknown.join(', ')}`, 422);
    const sensitive = level === 'sensible';
    const judging = sensitive ? judgingWords(draft) : [];
    if (judging.length > 0) throw new TrendDraftError(`Ton non neutre : ${judging.join(', ')}`, 422);

    // The subject's words can be off (two titles sharing "mondial u17"): the draft's title counts too.
    const existing =
      matchTrendForTopic(topic, trends) ??
      matchTrendForTopic({ words: keywords(`${draft.title} ${draft.hashtags.join(' ')}`), titles: [draft.title] }, trends);
    if (existing) {
      await client.query('UPDATE trends SET last_signal_at = NOW() WHERE slug = $1', [existing]);
      await client.query(`UPDATE confirmed_topics SET status = 'used' WHERE id = $1`, [topic.id]);
      await client.query('COMMIT');
      return { slug: existing, created: false, linked: 0, sensitive };
    }
    // Two separate caps: published trends (3) and sensitive drafts for a curator (2).
    const { rows: countRows } = await client.query<{ n: string }>(
      `SELECT COUNT(*) AS n FROM trends WHERE NOT sensitive AND auto_generated_at >= date_trunc('day', NOW() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'`,
    );
    if (!sensitive && Number(countRows[0]?.n ?? 0) >= AUTO_TREND_DAILY_CAP) {
      throw new TrendDraftError(`Plafond de ${AUTO_TREND_DAILY_CAP} tendances automatiques par jour atteint.`, 429);
    }
    if (sensitive) {
      // 409, not 429: the subject stays new for a later run and the other subjects go on.
      const { rows: sensitiveRows } = await client.query<{ n: string }>(
        `SELECT COUNT(*) AS n FROM trends WHERE sensitive AND auto_generated_at >= date_trunc('day', NOW() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'`,
      );
      if (Number(sensitiveRows[0]?.n ?? 0) >= SENSITIVE_DRAFT_DAILY_CAP) {
        throw new TrendDraftError(`Plafond de ${SENSITIVE_DRAFT_DAILY_CAP} brouillons sensibles par jour atteint.`, 409);
      }
    }
    const base = trendSlug(draft.title) || `tendance-${topic.id}`;
    const { rows: taken } = await client.query<{ slug: string }>(
      `SELECT slug FROM trends WHERE slug = $1 OR slug LIKE $1 || '-%'`,
      [base],
    );
    const used = new Set(taken.map((r) => r.slug));
    let slug = base;
    for (let i = 2; used.has(slug); i += 1) slug = `${base}-${i}`;
    await client.query(
      `INSERT INTO trends (slug, title, summary, context, hashtags, status, category, started_at, updated_at, published,
                           last_signal_at, auto_generated_at, topic_id, generated_by, sensitive)
       VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, 'montante', $6, NOW(), NOW(), $9, NOW(), NOW(), $7, $8, $10)`,
      [
        slug,
        draft.title,
        draft.summary,
        JSON.stringify(draft.context),
        JSON.stringify(draft.hashtags),
        draft.category,
        topic.id,
        draft.generatedBy,
        // Charter V2: a sensitive draft waits for a curator (NocoDB, `published`).
        !sensitive,
        sensitive,
      ],
    );
    await client.query(`UPDATE confirmed_topics SET status = 'used' WHERE id = $1`, [topic.id]);
    // Published videos of the last 3 days that clearly belong to it (same rule as the suggestion).
    const { rows: recent } = await client.query<{ id: string; title: string }>(
      `SELECT id, title FROM videos WHERE status = 'published' AND added_at > NOW() - interval '3 days'`,
    );
    const created: Trend = {
      slug,
      title: draft.title,
      summary: draft.summary,
      context: draft.context,
      hashtags: draft.hashtags,
      status: 'montante',
      category: draft.category,
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    let linked = 0;
    for (const v of recent) {
      if (suggestTrend(v.title, [created]) !== slug) continue;
      const res = await client.query('INSERT INTO video_trends (video_id, trend_slug) VALUES ($1, $2) ON CONFLICT DO NOTHING', [
        v.id,
        slug,
      ]);
      linked += res.rowCount ?? 0;
    }
    await client.query('COMMIT');
    return { slug, created: true, linked, sensitive };
  } catch (err) {
    if (!(err instanceof TrendDraftError && err.status === 422 && err.message.startsWith('Sujet hors charte'))) {
      await client.query('ROLLBACK').catch(() => undefined);
    }
    throw err;
  } finally {
    client.release();
  }
}

/** Trends written by a model in the last `hours`, for the daily digest (unpublished ones included). */
export async function getAutoTrends(
  hours: number,
): Promise<{ slug: string; title: string; summary: string; published: boolean; sensitive: boolean; generatedBy: string | null }[]> {
  if (!isDatabaseConfigured()) return [];
  await ensureSchema();
  const { rows } = await getPool().query<{ slug: string; title: string; summary: string; published: boolean; sensitive: boolean; generated_by: string | null }>(
    `SELECT slug, title, summary, published, sensitive, generated_by FROM trends
     WHERE auto_generated_at > NOW() - make_interval(hours => $1) ORDER BY auto_generated_at DESC`,
    [hours],
  );
  return rows.map((r) => ({
    slug: r.slug,
    title: r.title,
    summary: r.summary,
    published: r.published,
    sensitive: r.sensitive,
    generatedBy: r.generated_by,
  }));
}

/** Store signals from a pluggable input; a URL already stored is skipped. Old signals are deleted. */
export async function insertSignals(signals: SignalInput[]): Promise<{ created: number }> {
  if (!isDatabaseConfigured()) throw new Error('Base de données non configurée.');
  await ensureSchema();
  const pool = getPool();
  await pool.query(`DELETE FROM signals WHERE published_at < NOW() - make_interval(days => $1)`, [SIGNAL_RETENTION_DAYS]);
  if (signals.length === 0) return { created: 0 };
  const { rowCount } = await pool.query(
    `INSERT INTO signals (source, author, title, url, published_at, engagement)
     SELECT * FROM jsonb_to_recordset($1::jsonb) AS s(source TEXT, author TEXT, title TEXT, url TEXT, "publishedAt" TIMESTAMPTZ, engagement INTEGER)
     ON CONFLICT (url) DO NOTHING`,
    [JSON.stringify(signals)],
  );
  return { created: rowCount ?? 0 };
}

/** Recent signals for the collection (GET /api/ingest/signals). */
export async function getSignals(hours = SIGNAL_MAX_AGE_HOURS): Promise<SignalInput[]> {
  if (!isDatabaseConfigured()) return [];
  await ensureSchema();
  const { rows } = await getPool().query<{ source: string; author: string; title: string; url: string; published_at: Date; engagement: number }>(
    `SELECT source, author, title, url, published_at, engagement FROM signals
     WHERE published_at > NOW() - make_interval(hours => $1) ORDER BY published_at DESC LIMIT 1000`,
    [hours],
  );
  return rows.map((r) => ({
    source: r.source,
    author: r.author,
    title: r.title,
    url: r.url,
    publishedAt: new Date(r.published_at).toISOString(),
    engagement: r.engagement,
  }));
}

export async function getConfirmedTopics(status: TopicStatus, hours: number): Promise<ConfirmedTopic[]> {
  if (!isDatabaseConfigured()) return [];
  await ensureSchema();
  const { rows } = await getPool().query<TopicRow>(
    `SELECT * FROM confirmed_topics
     WHERE status = $1 AND last_seen_at > NOW() - make_interval(hours => $2)
     ORDER BY jsonb_array_length(sources) DESC, last_seen_at DESC LIMIT 50`,
    [status, hours],
  );
  return rows.map(mapTopic);
}

export async function setTopicStatus(id: number, status: TopicStatus): Promise<ConfirmedTopic | null> {
  if (!isDatabaseConfigured()) throw new Error('Base de données non configurée.');
  await ensureSchema();
  const { rows } = await getPool().query<TopicRow>(
    'UPDATE confirmed_topics SET status = $2 WHERE id = $1 RETURNING *',
    [id, status],
  );
  return rows[0] ? mapTopic(rows[0]) : null;
}

/**
 * Ids added in the last two weeks whatever their status, and the two backlogs. `pending` counts only
 * collected videos: public submissions must never be able to stop the collection. Collected videos
 * pending for more than PENDING_EXPIRY_HOURS are rejected first.
 */
export async function getIngestQueue(): Promise<{ known: string[]; pending: number; submitted: number }> {
  if (!isDatabaseConfigured()) return { known: [], pending: 0, submitted: 0 };
  await ensureSchema();
  const pool = getPool();
  // Collected videos only: a public submission waits for a curator, however long.
  await pool.query(
    `UPDATE videos SET status = 'rejected',
       moderation_reason = LEFT(CONCAT_WS(' ; ', moderation_reason, 'rejet auto : en attente depuis plus de ' || $1::int || ' h'), 300)
     WHERE status = 'pending' AND submitted_by_hash IS NULL AND added_at < NOW() - make_interval(hours => $1::int)`,
    [PENDING_EXPIRY_HOURS],
  );
  const [known, pending] = await Promise.all([
    pool.query<{ id: string }>(
      // Pending ones too, however old; the rest is bounded, the collection only looks back 18 hours.
      `SELECT id FROM videos WHERE status = 'pending' OR added_at > NOW() - INTERVAL '14 days'`,
    ),
    pool.query<{ collected: string; submitted: string }>(
      `SELECT COUNT(*) FILTER (WHERE submitted_by_hash IS NULL) AS collected,
              COUNT(*) FILTER (WHERE submitted_by_hash IS NOT NULL) AS submitted
       FROM videos WHERE status = 'pending'`,
    ),
  ]);
  return {
    known: known.rows.map((r) => r.id),
    pending: Number(pending.rows[0]?.collected ?? 0),
    submitted: Number(pending.rows[0]?.submitted ?? 0),
  };
}

export interface DiscoveredChannel {
  channelId: string;
  name: string;
  category: Category;
  firstSeenAt: string;
  lastSeenAt: string;
  timesSeen: number;
}

/** A channel that has not charted for this long is no longer followed. */
export const DISCOVERED_CHANNEL_DAYS = 30;
/** RSS feeds the collection may add to the fixed list. */
export const DISCOVERED_CHANNEL_LIMIT = 40;

/** Channels charting at most DISCOVERED_CHANNEL_DAYS ago, the most recent and most frequent first. */
export async function getDiscoveredChannels(): Promise<DiscoveredChannel[]> {
  if (!isDatabaseConfigured()) return [];
  await ensureSchema();
  const { rows } = await getPool().query<{
    channel_id: string;
    name: string;
    category: Category;
    first_seen_at: Date;
    last_seen_at: Date;
    times_seen: number;
  }>(
    `SELECT * FROM discovered_channels WHERE last_seen_at > NOW() - make_interval(days => $1)
     ORDER BY last_seen_at DESC, times_seen DESC LIMIT $2`,
    [DISCOVERED_CHANNEL_DAYS, DISCOVERED_CHANNEL_LIMIT],
  );
  return rows.map((r) => ({
    channelId: r.channel_id,
    name: r.name,
    category: r.category,
    firstSeenAt: r.first_seen_at.toISOString(),
    lastSeenAt: r.last_seen_at.toISOString(),
    timesSeen: r.times_seen,
  }));
}

/** Record the chart channels of a run (already validated by the route), then return the followed ones. */
export async function recordDiscoveredChannels(
  channels: { channelId: string; name: string; category: Category }[],
): Promise<DiscoveredChannel[]> {
  if (!isDatabaseConfigured()) return [];
  await ensureSchema();
  const pool = getPool();
  for (const c of channels) {
    // The name and category follow the channel; the count only grows once per 12 h (two runs a day).
    await pool.query(
      `INSERT INTO discovered_channels (channel_id, name, category) VALUES ($1, $2, $3)
       ON CONFLICT (channel_id) DO UPDATE SET
         name = EXCLUDED.name,
         category = EXCLUDED.category,
         times_seen = discovered_channels.times_seen + CASE WHEN discovered_channels.last_seen_at < NOW() - INTERVAL '12 hours' THEN 1 ELSE 0 END,
         last_seen_at = NOW()`,
      [c.channelId, c.name, c.category],
    );
  }
  return getDiscoveredChannels();
}
