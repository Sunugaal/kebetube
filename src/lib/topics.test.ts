import { describe, expect, it } from 'vitest';
import { parseTopics } from './topics';

const topic = { words: ['ada', 'fass'], sources: ['A', 'B'], titles: ['Ada Fass gagne'] };

describe('parseTopics', () => {
  it('accepte un sujet confirmé et une liste vide', () => {
    expect(parseTopics({ topics: [topic] })).toEqual([topic]);
    expect(parseTopics({ topics: [] })).toEqual([]);
  });

  it('refuse un sujet porté par une seule source, même répétée', () => {
    expect(parseTopics({ topics: [{ ...topic, sources: ['A', 'A'] }] })).toBeNull();
  });

  it('refuse un corps inutilisable ou trop long', () => {
    expect(parseTopics(null)).toBeNull();
    expect(parseTopics({ topics: 'x' })).toBeNull();
    expect(parseTopics({ topics: [null] })).toBeNull();
    expect(parseTopics({ topics: Array(51).fill(topic) })).toBeNull();
  });

  it('nettoie les valeurs', () => {
    expect(parseTopics({ topics: [{ ...topic, titles: [' a ', 3, '', 'a'] }] })?.[0].titles).toEqual(['a']);
  });
});
