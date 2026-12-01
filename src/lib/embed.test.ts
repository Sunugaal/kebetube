import { describe, expect, it } from 'vitest';
import { embedUrl, findVideoLink, metaFromOEmbed, parseVideoUrl, videoIdFor } from './embed';

describe('parseVideoUrl', () => {
  it.each([
    'https://www.youtube.com/watch?v=abcdefghijk',
    'https://youtube.com/watch?v=abcdefghijk&t=42s',
    'https://m.youtube.com/watch?v=abcdefghijk',
    'https://youtu.be/abcdefghijk?si=xyz',
    'https://www.youtube.com/shorts/abcdefghijk',
    'https://www.youtube.com/embed/abcdefghijk',
    'https://www.youtube.com/live/abcdefghijk',
  ])('reconnaît le lien YouTube %s', (link) => {
    expect(parseVideoUrl(link)).toEqual({
      platform: 'youtube',
      sourceId: 'abcdefghijk',
      url: 'https://www.youtube.com/watch?v=abcdefghijk',
    });
  });

  it('reconnaît une vidéo TikTok et normalise le lien', () => {
    expect(parseVideoUrl('https://www.tiktok.com/@page_sn221/video/7312345678901234567?is_from_webapp=1')).toEqual({
      platform: 'tiktok',
      sourceId: '7312345678901234567',
      url: 'https://www.tiktok.com/@page_sn221/video/7312345678901234567',
    });
  });

  it('signale les liens courts TikTok à résoudre', () => {
    expect(parseVideoUrl('https://vm.tiktok.com/ZMabc123/')).toEqual({
      platform: 'tiktok',
      sourceId: null,
      url: 'https://vm.tiktok.com/ZMabc123/',
    });
  });

  it.each(['pas un lien', 'https://www.instagram.com/reel/abc/', 'https://www.youtube.com/watch?v=court', 'https://www.tiktok.com/@compte'])(
    'refuse %s',
    (link) => {
      expect(parseVideoUrl(link)).toBeNull();
    },
  );
});

describe('embeds', () => {
  it('construit des ids internes et des URLs de lecteur', () => {
    expect(videoIdFor('youtube', 'abcdefghijk')).toBe('yt-abcdefghijk');
    expect(videoIdFor('tiktok', '123')).toBe('tt-123');
    expect(embedUrl('youtube', 'abcdefghijk')).toContain('youtube-nocookie.com/embed/abcdefghijk');
    expect(embedUrl('tiktok', '123')).toContain('tiktok.com/player/v1/123');
  });
});

describe('metaFromOEmbed', () => {
  const url = 'https://www.tiktok.com/@pulsesenegal/video/7713935784235142401';

  it('prend les champs oEmbed quand ils sont présents', () => {
    expect(
      metaFromOEmbed({ title: ' Titre ', author_name: 'Pulse Sénégal', author_url: 'https://www.tiktok.com/@pulsesenegal', thumbnail_url: 'https://cdn/x.jpg' }, url),
    ).toEqual({ title: 'Titre', creatorName: 'Pulse Sénégal', creatorUrl: 'https://www.tiktok.com/@pulsesenegal', thumbnailUrl: 'https://cdn/x.jpg' });
  });

  it('se rabat sur le html d’intégration et le lien quand TikTok ne renvoie que l’iframe', () => {
    const html =
      '<blockquote class="tiktok-embed" cite="' + url + '" data-video-id="7713935784235142401"><section>' +
      '<a target="_blank" title="@pulsesenegal" href="https://www.tiktok.com/@pulsesenegal">@pulsesenegal</a> ' +
      'Le match d&#39;hier &amp; la réaction <a title="lions" href="#">#lions</a> ' +
      '<a target="_blank" title="♬ son original" href="#">♬ son original - Pulse</a></section></blockquote>';
    expect(metaFromOEmbed({ html }, url)).toEqual({
      title: "Le match d'hier & la réaction #lions",
      creatorName: '@pulsesenegal',
      creatorUrl: 'https://www.tiktok.com/@pulsesenegal',
      thumbnailUrl: null,
    });
  });

  it('laisse null ce qui est introuvable', () => {
    expect(metaFromOEmbed({}, 'https://www.youtube.com/watch?v=abcdefghijk')).toEqual({
      title: null,
      creatorName: null,
      creatorUrl: null,
      thumbnailUrl: null,
    });
  });

  it('garde l’auteur quand TikTok ne renvoie qu’une iframe (réponse réelle du 1er décembre 2026)', () => {
    const html = '<iframe height="578" width="325" src="https://www.tiktok.com/player/v1/7713935784235142401?embed_from=oembed"></iframe>';
    expect(metaFromOEmbed({ html }, url)).toEqual({
      title: null,
      creatorName: '@pulsesenegal',
      creatorUrl: 'https://www.tiktok.com/@pulsesenegal',
      thumbnailUrl: null,
    });
  });

  it('décode une seule fois et ignore les codes invalides', () => {
    const html = '<section>a &amp;lt; b &#x27; &#99999999;</section>';
    expect(metaFromOEmbed({ html }, url).title).toBe("a &lt; b ' &#99999999;");
  });
});

describe('findVideoLink', () => {
  it('trouve le lien dans le texte partagé', () => {
    expect(findVideoLink('', 'Regarde la vidéo de Brut. https://vm.tiktok.com/ZMabc123/ !', undefined)).toBe('https://vm.tiktok.com/ZMabc123/');
    expect(findVideoLink('Titre', 'https://exemple.sn puis https://youtu.be/DkJrxGjpIxM.')).toBe('https://youtu.be/DkJrxGjpIxM');
    expect(findVideoLink('https://www.tiktok.com/@a/video/7711749544022723873?_t=1&_r=1')).toBe('https://www.tiktok.com/@a/video/7711749544022723873?_t=1&_r=1');
  });

  it('ignore le reste', () => {
    expect(findVideoLink(undefined, '', 'bonjour', 'javascript:alert(1)', 'https://faux-tiktok.com/@a/video/7711749544022723873')).toBeNull();
  });
});
