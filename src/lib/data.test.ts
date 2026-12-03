import { describe, expect, it } from 'vitest';
import { getRelatedVideos, getTrends, getVideo, search, tiktokHandleFromUrl } from './data';

describe('search', () => {
  it('trouve sans accents et via les hashtags', async () => {
    const r = await search('lamb');
    expect(r.trends.map((t) => t.slug)).toContain('ada-fass-balla-gaye-2');
    // Videos of a matched trend are included even if their own title does not match.
    expect(r.videos.length).toBeGreaterThan(0);
  });

  it('exige tous les mots (ET)', async () => {
    expect((await search('debrief balla')).videos.map((v) => v.id)).toContain('yt-YV9kMCtNpl8');
    expect((await search('debrief gorée')).videos).toHaveLength(0);
  });

  it('renvoie vide pour une requête vide', async () => {
    expect(await search('   ')).toEqual({ trends: [], videos: [] });
  });
});

describe('ordre et liens', () => {
  it('place les tendances qui montent en premier', async () => {
    const trends = await getTrends();
    expect(trends[0].status).toBe('montante');
    expect(trends.at(-1)?.status).not.toBe('montante');
  });

  it('propose d’abord les vidéos de la même tendance, jamais la vidéo elle-même', async () => {
    const video = (await getVideo('yt-DkJrxGjpIxM'))!;
    const related = await getRelatedVideos(video);
    expect(related.map((v) => v.id)).not.toContain('yt-DkJrxGjpIxM');
    expect(related[0].trendSlugs).toContain('jeux-de-dames');
  });
});

describe('tiktokHandleFromUrl', () => {
  it('lit le pseudo d’un lien vidéo TikTok canonique', () => {
    expect(tiktokHandleFromUrl('https://www.tiktok.com/@GaindeYi/video/7714401442181713191')).toBe('gaindeyi');
    expect(tiktokHandleFromUrl('https://www.tiktok.com/@azoura.king.officiel/video/7708182289636789556')).toBe('azoura.king.officiel');
  });

  it('refuse tout autre lien', () => {
    expect(tiktokHandleFromUrl('https://vm.tiktok.com/ZMabc123/')).toBeNull();
    expect(tiktokHandleFromUrl('https://evil.example/@gaindeyi/video/1')).toBeNull();
    expect(tiktokHandleFromUrl('https://www.tiktok.com/@a%20b/video/1')).toBeNull();
  });
});
