import { createHmac, randomUUID } from 'node:crypto';
import type { NextRequest } from 'next/server';

export const DEVICE_COOKIE_NAME = 'kt_did';

function getSecret(): string {
  return process.env.DEVICE_HASH_SECRET?.trim() || process.env.KEBETUBE_API_KEY?.trim() || 'kebetube-dev-device-salt';
}

export function hashIdentifier(raw: string): string {
  return createHmac('sha256', getSecret()).update(raw).digest('hex');
}

/**
 * Derives an anonymous hashed device identifier without storing any raw IP address.
 * Prefers a random device cookie; falls back to a hashed (IP + User-Agent) fingerprint.
 */
export function resolveDeviceIdentity(req: NextRequest): { deviceHash: string; newCookieId?: string } {
  const existing = req.cookies.get(DEVICE_COOKIE_NAME)?.value?.trim();
  if (existing && /^[a-zA-Z0-9-]{16,64}$/.test(existing)) {
    return { deviceHash: hashIdentifier(`cookie:${existing}`) };
  }
  const newId = randomUUID();
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '';
  const ua = req.headers.get('user-agent') || '';
  const raw = forwarded ? `net:${forwarded}|${ua}` : `cookie:${newId}`;
  return { deviceHash: hashIdentifier(raw), newCookieId: newId };
}
