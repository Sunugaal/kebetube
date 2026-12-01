import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { isAuthorizedApiRequest } from './auth';
import { hashIdentifier } from './device';

describe('auth & device helpers', () => {
  it('accepte un Bearer token exact et refuse les tokens invalides', () => {
    vi.stubEnv('KEBETUBE_API_KEY', 'super-secret-key-123');
    const okReq = new NextRequest('https://kebetube.dakhine.tech/api/ingest/video', {
      headers: { authorization: 'Bearer super-secret-key-123' },
    });
    const badReq = new NextRequest('https://kebetube.dakhine.tech/api/ingest/video', {
      headers: { authorization: 'Bearer wrong-key' },
    });
    const emptyReq = new NextRequest('https://kebetube.dakhine.tech/api/ingest/video');

    expect(isAuthorizedApiRequest(okReq)).toBe(true);
    expect(isAuthorizedApiRequest(badReq)).toBe(false);
    expect(isAuthorizedApiRequest(emptyReq)).toBe(false);
    vi.unstubAllEnvs();
  });

  it('produit un hash deterministe sans exposer l identifiant brut', () => {
    vi.stubEnv('DEVICE_HASH_SECRET', 'salt-1');
    const h1 = hashIdentifier('cookie:abc');
    const h2 = hashIdentifier('cookie:abc');
    const h3 = hashIdentifier('cookie:def');
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).not.toContain('abc');
    vi.unstubAllEnvs();
  });
});
