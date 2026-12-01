/**
 * Print the SQL that loads src/data/*.json into an existing database (which the app only seeds
 * when it is empty) and hides the sample content. Review it, back up, then pipe it to psql.
 *
 *   npm run -s data:sql > launch.sql
 *
 * Safe to run again: rows edited by a curator are left alone, nothing is deleted.
 */
import { readFile } from 'node:fs/promises';

interface SeedTrend {
  slug: string;
  title: string;
  summary: string;
  context: string[];
  hashtags: string[];
  status: string;
  category: string;
  startedAt: string;
  updatedAt: string;
}

interface SeedVideo {
  id: string;
  platform: string;
  sourceId: string;
  url: string;
  title: string;
  creatorName: string;
  creatorUrl?: string;
  thumbnailUrl: string;
  category: string;
  trendSlugs: string[];
  addedAt: string;
  note?: string;
}

const SAMPLE_TRENDS = ['challenge-sabar', 'nouveau-son-mbalax', 'lions-football', 'embouteillages-dakar', 'proverbes-wolof'];

const read = async <T>(name: string): Promise<T> =>
  JSON.parse(await readFile(new URL(`../src/data/${name}.json`, import.meta.url), 'utf8')) as T;
const q = (value: string | undefined) => (value === undefined ? 'NULL' : `'${value.replaceAll("'", "''")}'`);
const json = (value: string[]) => `${q(JSON.stringify(value))}::jsonb`;

const trends = await read<SeedTrend[]>('trends');
const videos = await read<SeedVideo[]>('videos');
const out: string[] = ['BEGIN;'];

for (const t of trends) {
  out.push(
    `INSERT INTO trends (slug, title, summary, context, hashtags, status, category, started_at, updated_at, published) VALUES (${[q(t.slug), q(t.title), q(t.summary), json(t.context), json(t.hashtags), q(t.status), q(t.category), q(t.startedAt), q(t.updatedAt), 'TRUE'].join(', ')}) ON CONFLICT (slug) DO NOTHING;`,
  );
}
for (const v of videos) {
  // Already collected and still waiting: publish it. Any other status is a curator's decision.
  out.push(
    `INSERT INTO videos (id, platform, source_id, url, title, creator_name, creator_url, thumbnail_url, category, added_at, note, status) VALUES (${[q(v.id), q(v.platform), q(v.sourceId), q(v.url), q(v.title), q(v.creatorName), q(v.creatorUrl), q(v.thumbnailUrl), q(v.category), q(v.addedAt), q(v.note), "'published'"].join(', ')}) ON CONFLICT (id) DO UPDATE SET status = 'published', category = EXCLUDED.category WHERE videos.status = 'pending';`,
  );
  for (const slug of v.trendSlugs) {
    out.push(`INSERT INTO video_trends (video_id, trend_slug) VALUES (${q(v.id)}, ${q(slug)}) ON CONFLICT DO NOTHING;`);
  }
}
out.push(`UPDATE videos SET status = 'hidden' WHERE id LIKE 'ex-%' AND status <> 'hidden';`);
out.push(`UPDATE trends SET published = FALSE WHERE slug IN (${SAMPLE_TRENDS.map(q).join(', ')}) AND published;`);
out.push('COMMIT;');
console.log(out.join('\n'));
