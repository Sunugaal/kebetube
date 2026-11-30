import { describe, expect, it } from 'vitest';
import { normalize, relativeTime, slugify } from './format';

describe('relativeTime', () => {
  const now = new Date('2026-11-30T12:00:00Z');
  it.each([
    ['2026-11-30T11:59:30Z', "à l'instant"],
    ['2026-11-30T09:00:00Z', 'il y a 3 heures'],
    ['2026-11-29T12:00:00Z', 'hier'],
    ['2026-11-16T12:00:00Z', 'il y a 2 semaines'],
  ])('%s → %s', (iso, expected) => {
    expect(relativeTime(iso, now)).toBe(expected);
  });
});

describe('normalize / slugify', () => {
  it('ignore accents, casse et ponctuation', () => {
    expect(normalize('  Sénégal — Gaïndé !! ')).toBe('senegal gainde');
    expect(normalize('#Galsen')).toBe('#galsen');
  });
  it('fabrique des slugs', () => {
    expect(slugify('Ngoné famille Sénégalaise')).toBe('ngone-famille-senegalaise');
  });
});
