import { describe, expect, it } from 'vitest';
import trendsData from '@/data/trends.json';
import type { Trend } from '@/types';
import { suggestTrend } from './attach';

const trends = trendsData as Trend[];

describe('suggestTrend', () => {
  it.each([
    ['🤼 Ada Fass fait tomber le Lion !  #wiwsport', 'ada-fass-balla-gaye-2'],
    ['Série - Jeux de dames - Saison 2 - Episode 38 - VOSTFR', 'jeux-de-dames'],
    ['🇸🇳 Beach soccer : Oumar Ngalla Sylla confiant avant le duel', 'can-beach-soccer-saly'],
    ['Massacre de Thiaroye : 82 ans après', 'thiaroye-44'],
  ])('%s', (title, slug) => {
    expect(suggestTrend(title, trends)).toBe(slug);
  });

  it.each([
    'Mondial U17 : Lamine Sané peaufine ses derniers réglages avant le choc face à l’Australie !',
    'Sénégal vs Ouganda : Les Lions face au défi de l’efficacité offensive',
    'Urgent! Dakar Dem Dikk: Suspension des lignes',
    '',
  ])('ne devine pas : %s', (title) => {
    expect(suggestTrend(title, trends)).toBeNull();
  });

  it('ignore une tendance retombée et une égalité', () => {
    const t = trends.find((x) => x.slug === 'jeux-de-dames')!;
    expect(suggestTrend('Jeux de dames', [{ ...t, status: 'retombee' }])).toBeNull();
    expect(suggestTrend('Jeux de dames', [t, { ...t, slug: 'jeux-dames' }])).toBeNull();
  });
});
