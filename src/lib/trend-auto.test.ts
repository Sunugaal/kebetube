import { describe, expect, it } from 'vitest';
import trendsData from '@/data/trends.json';
import type { Trend } from '@/types';
import {
  draftCharterLevel,
  judgingWords,
  orderCandidates,
  listedTrends,
  matchTrendForTopic,
  parseTrendDraft,
  trendSlug,
  trendStatusFor,
  namedRoles,
  ungroundedFacts,
  ungroundedRoles,
} from './trend-auto';

const trends = trendsData as Trend[];
const now = Date.parse('2026-12-10T12:00:00Z');
const ago = (hours: number) => new Date(now - hours * 3600 * 1000).toISOString();

describe('trendStatusFor', () => {
  it('montante tant que jeune, au pic tant que les sources arrivent, retombée après 3 jours sans source', () => {
    expect(trendStatusFor(ago(10), ago(1), now)).toBe('montante');
    expect(trendStatusFor(ago(100), ago(5), now)).toBe('au-pic');
    expect(trendStatusFor(ago(100), ago(73), now)).toBe('retombee');
    expect(trendStatusFor(ago(10), ago(80), now)).toBe('retombee');
  });
});

describe('listedTrends', () => {
  const t = (slug: string, hours: number) => ({ slug, updatedAt: ago(500), lastSignalAt: ago(hours) });
  it('garde les tendances actives depuis moins de 10 jours', () => {
    const list = [t('a', 1), t('b', 50), t('c', 200), t('d', 300)];
    expect(listedTrends(list, now).map((x) => x.slug)).toEqual(['a', 'b', 'c']);
  });
  it('complète avec les plus récentes pour en montrer 3', () => {
    const list = [t('a', 1), t('old', 400), t('older', 600), t('oldest', 900)];
    expect(listedTrends(list, now).map((x) => x.slug)).toEqual(['a', 'old', 'older']);
  });
});

describe('trendSlug', () => {
  it('sans accents ni ponctuation', () => {
    expect(trendSlug('CAF Awards 2026 : Sadio Mané, Ballon d’Or ?')).toBe('caf-awards-2026-sadio-mane-ballon-d-or');
  });
});

const draft = {
  topicId: 11,
  title: 'CAF Awards 2026',
  summary: 'Achraf Hakimi a reçu le Ballon d’Or africain aux CAF Awards 2026, Sadio Mané était aussi nommé.',
  context: ['Les CAF Awards récompensent les meilleurs joueurs du continent.', 'La cérémonie avait lieu au Nigeria.'],
  hashtags: ['#CAF Awards', 'cafawards', '#Mané'],
  category: 'sport',
  generatedBy: 'ollama:qwen3.5:4b',
};
const titles = [
  'CAF AWARDS 2026 : ACHRAF HAKIMI SACRÉ BALLON D’OR AFRICAIN POUR LA DEUXIÈME FOIS CONSÉCUTIVE',
  '🚨EN DIRECT | CAF AWARDS 2026 BALLON DOR AFRICAIN SADIO MANE HAKIMI PAPE GUEYE',
  'CAF Awards : le Sénégal, champion d’Afrique, repart du Nigeria les pieds nus',
];

describe('parseTrendDraft', () => {
  it('accepte un brouillon complet et normalise les hashtags', () => {
    const d = parseTrendDraft(draft);
    expect(typeof d).toBe('object');
    expect((d as { hashtags: string[] }).hashtags).toEqual(['#cafawards', '#mane']);
  });
  it.each([
    [{ topicId: 0 }, 'topicId'],
    [{ title: 'CAF' }, 'titre'],
    [{ summary: 'Trop court.' }, 'résumé'],
    [{ context: ['Une seule phrase de contexte ici.'] }, 'contexte'],
    [{ hashtags: ['#a'] }, 'hashtags'],
    [{ category: 'politique' }, 'catégorie'],
    [{ summary: 'Voir https://exemple.com pour tout savoir sur les CAF Awards 2026.' }, 'résumé'],
  ])('refuse %j', (patch, reason) => {
    expect(parseTrendDraft({ ...draft, ...patch })).toContain(reason);
  });
});

describe('ungroundedFacts', () => {
  it('ne signale rien quand noms et chiffres viennent des titres', () => {
    expect(ungroundedFacts(draft, titles)).toEqual([]);
  });
  it('signale un lieu, un score ou un nom inventés', () => {
    const invented = { ...draft, context: ['La cérémonie avait lieu à Lagos.', 'Le Sénégal a gagné 2-1 grâce à Ismaila Sarr.'] };
    expect(ungroundedFacts(invented, titles)).toEqual(['Lagos', '2-1', 'Ismaila', 'Sarr']);
  });
});

describe('ungroundedRoles', () => {
  // Titres réels du 4 décembre 2026 (sujets 29 et 40).
  const sonko = [
    'Présidentielle 2029 : Ousmane Sonko lance un défi au président Bassirou Diomaye Faye',
    'Ousmane Sonko accuse Bassirou Diomaye Faye de violer la Constitution',
    'New York Times : Le président de l’Assemblée nationale, Ousmane Sonko, vide son sac',
    'Drame de Bargny : le Premier ministre Al Aminou Lô attendu auprès des familles',
    'CAF Awards : Le vote sans aucune logique du sélectionneur national, Patrick Vieira',
  ];
  const d = (summary: string) => ({ title: 'Ousmane Sonko accuse Bassirou Diomaye Faye', summary, context: [] });

  it('lit la fonction, son complément et le nom, avant ou après', () => {
    expect(namedRoles('Le président de l’Assemblée nationale, Ousmane Sonko, vide son sac')).toEqual([
      { role: 'president de l assemblee nationale', name: ['ousmane', 'sonko'], label: 'président de l Assemblée nationale Ousmane Sonko' },
    ]);
    expect(namedRoles('Ousmane Sonko, ancien ministre, répond.')).toEqual([
      { role: 'ancien ministre', name: ['ousmane', 'sonko'], label: 'Ousmane Sonko ancien ministre' },
    ]);
    expect(namedRoles('Le président a « exagéré le déficit ».')).toEqual([]);
  });
  it('refuse « le président Ousmane Sonko » quand les sources disent président de l’Assemblée', () => {
    expect(ungroundedRoles(d('Le président Ousmane Sonko dénonce une violation constitutionnelle.'), sonko)).toEqual([
      'président Ousmane Sonko',
    ]);
  });
  it('refuse « ministre » pour un Premier ministre', () => {
    expect(ungroundedRoles(d('Selon la presse, le ministre Al Aminou Lô est attendu à Bargny.'), sonko)).toEqual(['ministre Al Aminou Lô']);
  });
  it('accepte une fonction tirée des sources, même avec un nom abrégé', () => {
    const ok = d('Selon plusieurs médias, Ousmane Sonko accuse le président Bassirou Diomaye Faye de violer la Constitution.');
    expect(ungroundedRoles(ok, sonko)).toEqual([]);
    expect(ungroundedRoles(d('Le président Faye est mis en cause par Ousmane Sonko, selon la presse.'), sonko)).toEqual([]);
    expect(ungroundedRoles(d('Ousmane Sonko, président de l’Assemblée nationale, accuse le chef de l’État.'), sonko)).toEqual([]);
    expect(ungroundedRoles(d('Le Premier ministre Al Aminou Lô est attendu, selon plusieurs médias.'), sonko)).toEqual([]);
    expect(ungroundedRoles(d('Le sélectionneur Patrick Vieira est critiqué pour son vote aux CAF Awards.'), sonko)).toEqual([]);
  });
});

describe('charte V2', () => {
  it('classe armée et justice en sensible, un meurtre en interdit, les CAF Awards en libre', () => {
    const t = ['Fuite de documents : l’armée sénégalaise dément et ouvre une enquête'];
    expect(draftCharterLevel({ ...draft, title: 'Fuite de documents militaires' }, t)).toBe('sensible');
    expect(draftCharterLevel(draft, ['Un homme poignardé à Pikine'])).toBe('interdit');
    expect(draftCharterLevel(draft, titles)).toBe('libre');
  });
  it('réserve la première place à un sujet libre et écarte l’interdit', () => {
    const news = { id: 1, titles: ['Le ministre répond à l’opposition'] };
    const army = { id: 2, titles: ['L’armée ouvre une enquête'] };
    const crime = { id: 3, titles: ['Un homme poignardé à Pikine'] };
    const music = { id: 4, titles: ['Wally Seck au Grand Théâtre'] };
    const ordered = orderCandidates([news, army, crime, music]);
    expect(ordered.map((t) => t.id)).toEqual([4, 1, 2]);
    expect(ordered.map((t) => t.sensitive)).toEqual([false, true, true]);
    expect(orderCandidates([news]).map((t) => t.id)).toEqual([1]);
  });
  it('repère les mots qui jugent', () => {
    expect(judgingWords({ ...draft, summary: 'Une fuite honteuse : l’armée humiliée selon plusieurs médias.' })).toEqual(['honteuse', 'humiliee']);
    expect(judgingWords(draft)).toEqual([]);
  });
});

describe('matchTrendForTopic', () => {
  it('retrouve la tendance existante, même retombée', () => {
    const topic = { words: ['ada', 'fass'], titles: ['Ada Fass - Balla Gaye 2 : entre surprise et déception'] };
    expect(matchTrendForTopic(topic, trends)).toBe('ada-fass-balla-gaye-2');
    expect(matchTrendForTopic({ words: ['massacre', 'thiaroye'], titles: ['Massacre de Thiaroye : Thiès se souvient'] }, trends)).toBe(
      'thiaroye-44',
    );
  });
  it('ne rattache pas un sujet nouveau', () => {
    expect(matchTrendForTopic({ words: ['mane', 'sadio'], titles }, trends)).toBeNull();
  });
});
