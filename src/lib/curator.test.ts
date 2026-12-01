import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkPassword, createSession, isCuratorPageEnabled, isValidSession, recordFailure, tooManyFailures } from './curator';

afterEach(() => vi.unstubAllEnvs());
const set = (pwd: string) => vi.stubEnv('CURATOR_PASSWORD', pwd);
const GOOD = 'mot-de-passe-commun';

describe('accès à la veille', () => {
  it('reste fermé sans mot de passe assez long', () => {
    for (const pwd of ['', 'court']) {
      set(pwd);
      expect(isCuratorPageEnabled()).toBe(false);
      expect(checkPassword(pwd)).toBe(false);
      expect(createSession()).toBeNull();
    }
  });

  it('compare le mot de passe', () => {
    set(GOOD);
    expect(checkPassword(GOOD)).toBe(true);
    for (const bad of ['', GOOD + 'x', undefined, {}, 'x'.repeat(201)]) expect(checkPassword(bad)).toBe(false);
  });

  it('signe la session, l’expire et l’annule si le mot de passe change', () => {
    set(GOOD);
    const session = createSession()!;
    expect(isValidSession(session)).toBe(true);
    expect(isValidSession(session, Date.now() + 31 * 86_400_000)).toBe(false);
    expect(isValidSession(session.replace(/^\d/, '9'))).toBe(false);
    for (const bad of [undefined, '', 'x.y', `${Date.now() + 1e9}.${'0'.repeat(64)}`]) expect(isValidSession(bad)).toBe(false);
    set('un-autre-mot-de-passe');
    expect(isValidSession(session)).toBe(false);
  });

  it('bloque après trop d’échecs, par client', () => {
    const t = Date.now();
    for (let i = 0; i < 8; i++) recordFailure('a', t);
    expect(tooManyFailures('a', t)).toBe(true);
    expect(tooManyFailures('b', t)).toBe(false);
    expect(tooManyFailures('a', t + 16 * 60_000)).toBe(false);
  });
});
