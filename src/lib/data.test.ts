import { describe, expect, it } from 'vitest';
import { getRelatedVideos, getTrends, getVideo, search } from './data';

describe('search', () => {
  it('trouve sans accents et via les hashtags', async () => {
    const r = await search('gainde');
    expect(r.trends.map((t) => t.slug)).toContain('lions-football');
    // Videos of a matched trend are included even if their own title does not match.
    expect(r.videos.length).toBeGreaterThan(0);
  });

  it('exige tous les mots (ET)', async () => {
    expect((await search('sabar diaspora')).videos.map((v) => v.id)).toContain('ex-2');
    expect((await search('sabar gorée')).videos).toHaveLength(0);
  });

  it('renvoie vide pour une requête vide', async () => {
    expect(await search('   ')).toEqual({ trends: [], videos: [] });
  });
});

describe('ordre et liens', () => {
  it('place les tendances qui montent avant les retombées', async () => {
    const trends = await getTrends();
    expect(trends[0].status).toBe('montante');
    expect(trends.at(-1)?.status).toBe('retombee');
  });

  it('propose d’abord les vidéos de la même tendance, jamais la vidéo elle-même', async () => {
    const video = (await getVideo('ex-3'))!;
    const related = await getRelatedVideos(video);
    expect(related.map((v) => v.id)).not.toContain('ex-3');
    expect(related[0].trendSlugs).toContain('nouveau-son-mbalax');
  });
});
