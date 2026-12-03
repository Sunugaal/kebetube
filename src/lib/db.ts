import { Pool, type PoolClient } from 'pg';
import trendsSeed from '@/data/trends.json';
import videosSeed from '@/data/videos.json';

declare global {
  var __kebetubePool: Pool | undefined;
  var __kebetubeSchemaPromise: Promise<void> | undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('DATABASE_URL is not configured');
  }
  if (!globalThis.__kebetubePool) {
    globalThis.__kebetubePool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
    });
  }
  return globalThis.__kebetubePool;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS trends (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  context JSONB NOT NULL DEFAULT '[]'::jsonb,
  hashtags JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL CHECK (status IN ('montante', 'au-pic', 'retombee')),
  category TEXT NOT NULL CHECK (category IN ('musique', 'humour', 'culture', 'societe', 'sport', 'religion')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS videos (
  id TEXT PRIMARY KEY,
  platform TEXT NOT NULL CHECK (platform IN ('youtube', 'tiktok')),
  source_id TEXT,
  url TEXT,
  title TEXT NOT NULL,
  creator_name TEXT NOT NULL,
  creator_url TEXT,
  thumbnail_url TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('musique', 'humour', 'culture', 'societe', 'sport', 'religion')),
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  note TEXT,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'pending', 'rejected', 'hidden')),
  submitted_by_hash TEXT,
  moderation_score INTEGER,
  moderation_reason TEXT
);

CREATE TABLE IF NOT EXISTS video_trends (
  video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  trend_slug TEXT NOT NULL REFERENCES trends(slug) ON DELETE CASCADE,
  PRIMARY KEY (video_id, trend_slug)
);

CREATE TABLE IF NOT EXISTS reactions (
  id SERIAL PRIMARY KEY,
  target_type TEXT NOT NULL CHECK (target_type IN ('trend', 'video')),
  target_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('valide', 'polemique', 'deja_vu')),
  device_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (target_type, target_id, device_hash)
);

CREATE TABLE IF NOT EXISTS reports (
  id SERIAL PRIMARY KEY,
  target_type TEXT NOT NULL CHECK (target_type IN ('trend', 'video')),
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  device_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (target_type, target_id, device_hash)
);

CREATE TABLE IF NOT EXISTS search_logs (
  id SERIAL PRIMARY KEY,
  query TEXT NOT NULL,
  result_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS confirmed_topics (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  words JSONB NOT NULL DEFAULT '[]'::jsonb,
  sources JSONB NOT NULL DEFAULT '[]'::jsonb,
  titles JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'used', 'ignored')),
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Signals from pluggable inputs (X first, docs/prd-collecte-x.md): read by the collection, kept 7 days.
CREATE TABLE IF NOT EXISTS signals (
  id SERIAL PRIMARY KEY,
  source TEXT NOT NULL,
  author TEXT NOT NULL,
  title TEXT NOT NULL,
  url TEXT NOT NULL UNIQUE,
  published_at TIMESTAMPTZ NOT NULL,
  engagement INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS signals_published_at_idx ON signals (published_at);

-- Channels seen in the YouTube SN chart: followed by the collection while they keep charting.
CREATE TABLE IF NOT EXISTS discovered_channels (
  channel_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('musique', 'humour', 'culture', 'societe', 'sport', 'religion')),
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  times_seen INTEGER NOT NULL DEFAULT 1
);

-- Set when the collection published a video without a curator (daily cap, daily digest).
ALTER TABLE videos ADD COLUMN IF NOT EXISTS auto_published_at TIMESTAMPTZ;

-- Automatic trends (docs/prd-tendances-auto.md): last source seen (drives the status), and for
-- trends written by a model, when, from which subject and by which model.
ALTER TABLE trends ADD COLUMN IF NOT EXISTS last_signal_at TIMESTAMPTZ;
UPDATE trends SET last_signal_at = updated_at WHERE last_signal_at IS NULL;
ALTER TABLE trends ADD COLUMN IF NOT EXISTS auto_generated_at TIMESTAMPTZ;
ALTER TABLE trends ADD COLUMN IF NOT EXISTS topic_id INTEGER;
ALTER TABLE trends ADD COLUMN IF NOT EXISTS generated_by TEXT;
    ALTER TABLE trends ADD COLUMN IF NOT EXISTS sensitive BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_videos_status_added ON videos (status, added_at DESC);
CREATE INDEX IF NOT EXISTS idx_video_trends_slug ON video_trends (trend_slug);
CREATE INDEX IF NOT EXISTS idx_reactions_target ON reactions (target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_confirmed_topics_seen ON confirmed_topics (last_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_target ON reports (target_type, target_id);
`;

const SAMPLE_TREND_SLUGS = [
  'challenge-sabar',
  'nouveau-son-mbalax',
  'lions-football',
  'embouteillages-dakar',
  'proverbes-wolof',
];

interface SeedVideoRow {
  id: string;
  platform: string;
  sourceId?: string;
  url?: string;
  title: string;
  creatorName: string;
  creatorUrl?: string;
  thumbnailUrl: string;
  category: string;
  trendSlugs: string[];
  addedAt: string;
  note?: string;
}

export interface LaunchSyncResult {
  trendsInserted: number;
  videosUpserted: number;
  linksInserted: number;
  sampleVideosHidden: number;
  sampleTrendsHidden: number;
}

async function applySeedCatalog(
  client: PoolClient,
  promotePendingVideos: boolean,
): Promise<{ trendsInserted: number; videosUpserted: number; linksInserted: number }> {
  let trendsInserted = 0;
  let videosUpserted = 0;
  let linksInserted = 0;

  for (const t of trendsSeed) {
    const res = await client.query(
      `INSERT INTO trends (slug, title, summary, context, hashtags, status, category, started_at, updated_at, published)
       VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6, $7, $8, $9, TRUE)
       ON CONFLICT (slug) DO NOTHING`,
      [
        t.slug,
        t.title,
        t.summary,
        JSON.stringify(t.context),
        JSON.stringify(t.hashtags),
        t.status,
        t.category,
        t.startedAt,
        t.updatedAt,
      ],
    );
    trendsInserted += res.rowCount ?? 0;
  }

  const videoConflictClause = promotePendingVideos
    ? `ON CONFLICT (id) DO UPDATE SET status = 'published', category = EXCLUDED.category WHERE videos.status = 'pending'`
    : 'ON CONFLICT (id) DO NOTHING';

  for (const v of videosSeed as SeedVideoRow[]) {
    const res = await client.query(
      `INSERT INTO videos (id, platform, source_id, url, title, creator_name, creator_url, thumbnail_url, category, added_at, note, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'published')
       ${videoConflictClause}`,
      [
        v.id,
        v.platform,
        v.sourceId ?? null,
        v.url ?? null,
        v.title,
        v.creatorName,
        v.creatorUrl ?? null,
        v.thumbnailUrl,
        v.category,
        v.addedAt,
        v.note ?? null,
      ],
    );
    videosUpserted += res.rowCount ?? 0;
    for (const slug of v.trendSlugs ?? []) {
      const linkRes = await client.query(
        `INSERT INTO video_trends (video_id, trend_slug) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [v.id, slug],
      );
      linksInserted += linkRes.rowCount ?? 0;
    }
  }

  return { trendsInserted, videosUpserted, linksInserted };
}

async function seedInitialData(pool: Pool): Promise<void> {
  const { rows } = await pool.query<{ trends_count: string; videos_count: string }>(
    'SELECT (SELECT COUNT(*) FROM trends) AS trends_count, (SELECT COUNT(*) FROM videos) AS videos_count',
  );
  if (Number(rows[0]?.trends_count ?? 0) > 0 || Number(rows[0]?.videos_count ?? 0) > 0) {
    return;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await applySeedCatalog(client, false);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Synchronize src/data/*.json into an already-seeded database and hide sample items.
 * Safe to run repeatedly: curated videos that are not pending are left untouched.
 */
export async function syncLaunchData(): Promise<LaunchSyncResult> {
  await ensureSchema();
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const catalog = await applySeedCatalog(client, true);
    const hiddenVideosRes = await client.query(
      `UPDATE videos SET status = 'hidden' WHERE id LIKE 'ex-%' AND status <> 'hidden'`,
    );
    const hiddenTrendsRes = await client.query(
      `UPDATE trends SET published = FALSE WHERE slug = ANY($1::text[]) AND published`,
      [SAMPLE_TREND_SLUGS],
    );
    await client.query('COMMIT');
    return {
      ...catalog,
      sampleVideosHidden: hiddenVideosRes.rowCount ?? 0,
      sampleTrendsHidden: hiddenTrendsRes.rowCount ?? 0,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function ensureSchema(): Promise<void> {
  if (!isDatabaseConfigured()) return;
  if (!globalThis.__kebetubeSchemaPromise) {
    globalThis.__kebetubeSchemaPromise = (async () => {
      const pool = getPool();
      await pool.query(SCHEMA_SQL);
      await seedInitialData(pool);
    })().catch((err) => {
      globalThis.__kebetubeSchemaPromise = undefined;
      throw err;
    });
  }
  return globalThis.__kebetubeSchemaPromise;
}
