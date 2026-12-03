import { describe, expect, it } from 'vitest';
import { cleanSignalText, parseSignals } from './signals';

const now = Date.parse('2026-12-03T10:00:00Z');
const post = (over: Record<string, unknown> = {}) => ({
  source: 'x',
  author: '@JoueursSN',
  title: 'CAF Awards : Sadio Mané et Pape Gueye dans le onze de l’année 🇸🇳 https://t.co/abc #CAFAwards',
  url: 'https://x.com/JoueursSN/status/1',
  publishedAt: '2026-12-03T08:00:00Z',
  engagement: 120,
  ...over,
});

describe('signaux', () => {
  it('nettoie le texte : liens, mentions, emojis', () => {
    expect(cleanSignalText('Bravo @wiwsport 🇸🇳🔥 https://t.co/x #Lions')).toBe('Bravo Lions');
  });
  it('garde un post valide, normalise source et pseudo', () => {
    const parsed = parseSignals({ signals: [post()] }, now);
    expect(parsed?.skipped).toBe(0);
    expect(parsed?.signals[0]).toMatchObject({ source: 'x', author: 'JoueursSN', engagement: 120 });
    expect(parsed?.signals[0].title).toBe('CAF Awards : Sadio Mané et Pape Gueye dans le onze de l’année CAFAwards');
  });
  it('écarte le vieux, l’invalide, le doublon et l’interdit sans refuser les autres', () => {
    const parsed = parseSignals(
      {
        signals: [
          post(),
          post({ url: 'https://x.com/a/status/2', publishedAt: '2026-11-30T08:00:00Z' }),
          post({ url: 'http://x.com/a/status/3' }),
          post(),
          post({ url: 'https://x.com/a/status/4', title: 'Un homme poignardé à Pikine ce matin' }),
          post({ url: 'https://x.com/a/status/5', source: 'X Twitter' }),
        ],
      },
      now,
    );
    expect(parsed?.signals).toHaveLength(1);
    expect(parsed?.skipped).toBe(5);
  });
  it('refuse un corps inutilisable', () => {
    expect(parseSignals({}, now)).toBeNull();
    expect(parseSignals({ signals: Array(201).fill(post()) }, now)).toBeNull();
  });
});
