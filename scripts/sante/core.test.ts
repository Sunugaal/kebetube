import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { OUTPUT, buildWorkflow, serialize } from './build-n8n.mjs';
import { classify, deadVideos } from './core.mjs';

const checks = (...codes: (number | undefined)[]) => codes.map((statusCode, i) => ({ id: `yt-${i}`, title: 't', statusCode }));

describe('santé des vidéos', () => {
  it('ne condamne que sur une réponse claire', () => {
    expect([200, 404, 401, 403, 400, 429, 500, undefined].map(classify)).toEqual([
      'alive', 'dead', 'dead', 'dead', 'unknown', 'unknown', 'unknown', 'unknown',
    ]);
  });

  it('masque les vidéos mortes', () => {
    const [hidden, ...rest] = deadVideos(checks(200, 404, 429));
    expect(rest).toEqual([]);
    expect(hidden).toMatchObject({ id: 'yt-1', body: { status: 'hidden' } });
  });

  it('abandonne si YouTube semble nous bloquer', () => {
    expect(() => deadVideos(checks(403, 403))).toThrow('abandonné');
    expect(() => deadVideos(checks(429, 429))).toThrow('abandonné');
    expect(() => deadVideos(checks(...Array(10).fill(200), ...Array(6).fill(403)))).toThrow('abandonné');
    expect(deadVideos([])).toEqual([]);
  });
});

describe('workflow n8n', () => {
  it('est à jour (sinon : npm run sante:n8n)', () => {
    expect(readFileSync(OUTPUT, 'utf8')).toBe(serialize(buildWorkflow()));
  });

  it('exécute les nœuds Code comme n8n', () => {
    const code = (name: string) => buildWorkflow().nodes.find((n) => n.name === name)?.parameters.jsCode as string;
    const videos = [
      { id: 'yt-a', platform: 'youtube', url: 'https://www.youtube.com/watch?v=a', title: 'A' },
      { id: 'tt-b', platform: 'tiktok', url: 'https://www.tiktok.com/@x/video/1', title: 'B' },
      { id: 'yt-c', platform: 'youtube', url: 'https://www.youtube.com/watch?v=c', title: 'C' },
    ];
    const listed = new Function('$input', code('Vidéos YouTube'))({ first: () => ({ json: { videos } }) }) as { json: { id: string } }[];
    expect(listed.map((i) => i.json.id)).toEqual(['yt-a', 'yt-c']);
    const dead = new Function('$', '$input', code('Vidéos mortes'))(() => ({ all: () => listed }), {
      all: () => [{ json: { statusCode: 200 }, pairedItem: { item: 0 } }, { json: { statusCode: 404 }, pairedItem: { item: 1 } }],
    }) as { json: { id: string } }[];
    expect(dead.map((i) => i.json.id)).toEqual(['yt-c']);
  });
});
