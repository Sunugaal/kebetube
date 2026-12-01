import type { MetadataRoute } from 'next';

/**
 * Installable app (Android): once installed, Kebetube appears in the share sheet of TikTok and
 * YouTube. The shared link only prefills the form, nothing is sent without a tap.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Kebetube',
    short_name: 'Kebetube',
    description: 'Les vidéos YouTube et TikTok qui font parler le Sénégal et la diaspora, expliquées.',
    lang: 'fr',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#f9fafb',
    theme_color: '#dc2626',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    share_target: {
      action: '/app/proposer',
      method: 'get',
      enctype: 'application/x-www-form-urlencoded',
      params: { title: 'title', text: 'text', url: 'url' },
    },
  };
}
