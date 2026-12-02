import { describe, expect, it } from 'vitest';
import { cleanCreatorName, cleanTitle, normalize, relativeTime, slugify, tiktokImageUrl } from './format';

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

describe('cleanTitle', () => {
  it('nettoie un titre saisi', () => {
    expect(cleanTitle('  Le pas\n de   sabar 🇸🇳 ')).toBe('Le pas de sabar 🇸🇳');
  });

  it('refuse l’inutilisable', () => {
    for (const bad of [undefined, 3, '', 'ab', 'x'.repeat(141), 'Voir https://spam.example', 'www.spam.example gratuit']) {
      expect(cleanTitle(bad)).toBeUndefined();
    }
  });
});

describe('tiktokImageUrl', () => {
  it('accepte les CDN d’images TikTok en https', () => {
    for (const url of [
      'https://p16-sign-va.tiktokcdn.com/obj/tos-maliva-p-0068/abc~tplv-photomode.jpeg?x-expires=1&x-signature=y',
      'https://p19-common-sign.tiktokcdn-us.com/tos/abc.webp',
      'https://p16-sign.tiktokcdn-eu.com/abc.jpeg',
      'https://p3.ibyteimg.com/abc.jpg',
    ]) {
      expect(tiktokImageUrl(url)).toBe(new URL(url).toString());
    }
  });

  it('refuse tout autre hôte, http, identifiants et ports (SSRF)', () => {
    for (const url of [
      'http://p16-sign-va.tiktokcdn.com/a.jpg',
      'https://tiktokcdn.com.evil.example/a.jpg',
      'https://eviltiktokcdn.com/a.jpg',
      'https://user:pass@p16.tiktokcdn.com/a.jpg',
      'https://p16.tiktokcdn.com:8443/a.jpg',
      'https://169.254.169.254/latest/meta-data',
      'https://localhost/a.jpg',
      'pas une url',
      42,
      undefined,
    ]) {
      expect(tiktokImageUrl(url)).toBeUndefined();
    }
  });
});

describe('cleanCreatorName', () => {
  it('nettoie le nom et refuse liens, vide et texte trop long', () => {
    expect(cleanCreatorName('  Gaïndé\n Yi 🇸🇳 ')).toBe('Gaïndé Yi 🇸🇳');
    expect(cleanCreatorName('voir https://x.y')).toBeUndefined();
    expect(cleanCreatorName('   ')).toBeUndefined();
    expect(cleanCreatorName('a'.repeat(81))).toBeUndefined();
    expect(cleanCreatorName(null)).toBeUndefined();
  });
});
