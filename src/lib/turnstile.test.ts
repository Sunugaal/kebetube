import { afterEach, describe, expect, it, vi } from 'vitest';
import { turnstileSiteKey, verifyTurnstile } from './turnstile';

const answer = (body: unknown) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body))));
const enable = () => {
  vi.stubEnv('TURNSTILE_SITE_KEY', 'site');
  vi.stubEnv('TURNSTILE_SECRET_KEY', 'secret');
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('verifyTurnstile', () => {
  it('est désactivé sans les deux clés', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('TURNSTILE_SITE_KEY', 'site');
    vi.stubEnv('TURNSTILE_SECRET_KEY', '');
    expect(turnstileSiteKey()).toBeNull();
    expect(await verifyTurnstile(undefined)).toBe('ok');
  });

  it('refuse sans jeton, sans appeler Cloudflare', async () => {
    enable();
    answer({ success: true });
    expect(await verifyTurnstile(undefined)).toBe('refused');
    expect(await verifyTurnstile('x'.repeat(2049))).toBe('refused');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('suit la réponse de Cloudflare et n’envoie pas d’IP', async () => {
    enable();
    answer({ success: true, action: 'submit-video' });
    expect(await verifyTurnstile('t')).toBe('ok');
    expect(JSON.parse(vi.mocked(fetch).mock.calls[0][1]?.body as string)).toEqual({ secret: 'secret', response: 't' });
    answer({ success: true, action: 'autre' });
    expect(await verifyTurnstile('t')).toBe('refused');
    answer({ success: false, 'error-codes': ['timeout-or-duplicate'] });
    expect(await verifyTurnstile('t')).toBe('refused');
  });

  it('distingue une panne d’un refus', async () => {
    enable();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    answer({ success: false, 'error-codes': ['invalid-input-secret'] });
    expect(await verifyTurnstile('t')).toBe('unavailable');
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('réseau'))));
    expect(await verifyTurnstile('t')).toBe('unavailable');
  });
});
