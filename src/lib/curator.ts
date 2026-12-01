/** Access to the private curator page: one shared password, no account. */
import { createHmac, timingSafeEqual } from 'node:crypto';

export const CURATOR_COOKIE = 'kt_veille';
export const CURATOR_SESSION_DAYS = 30;
const MIN_PASSWORD_LENGTH = 12;

function password(): string | null {
  const value = process.env.CURATOR_PASSWORD?.trim() ?? '';
  return value.length >= MIN_PASSWORD_LENGTH ? value : null;
}

export function isCuratorPageEnabled(): boolean {
  return password() !== null;
}

const hmac = (key: string, text: string) => createHmac('sha256', key).update(text).digest();

/** The password is part of the key, so changing it ends every session. */
function sessionKey(pwd: string): string {
  return `veille|${process.env.DEVICE_HASH_SECRET?.trim() ?? ''}|${pwd}`;
}

export function checkPassword(candidate: unknown): boolean {
  const expected = password();
  if (!expected || typeof candidate !== 'string' || candidate.length > 200) return false;
  // Digests have a fixed length: the comparison reveals nothing about the password.
  return timingSafeEqual(hmac('compare', candidate), hmac('compare', expected));
}

export function createSession(now = Date.now()): string | null {
  const pwd = password();
  if (!pwd) return null;
  const expires = String(now + CURATOR_SESSION_DAYS * 86_400_000);
  return `${expires}.${hmac(sessionKey(pwd), expires).toString('hex')}`;
}

export function isValidSession(cookie: string | undefined, now = Date.now()): boolean {
  const pwd = password();
  const match = cookie?.match(/^(\d{13})\.([0-9a-f]{64})$/);
  if (!pwd || !match || Number(match[1]) < now) return false;
  return timingSafeEqual(Buffer.from(match[2], 'hex'), hmac(sessionKey(pwd), match[1]));
}

const WINDOW_MS = 15 * 60_000;
const MAX_PER_CLIENT = 8;
const MAX_TOTAL = 100;
let failures: { client: string; at: number }[] = [];

/** In memory: enough for one container, and no address is written anywhere. */
export function tooManyFailures(client: string, now = Date.now()): boolean {
  failures = failures.filter((f) => now - f.at < WINDOW_MS);
  return failures.length >= MAX_TOTAL || failures.filter((f) => f.client === client).length >= MAX_PER_CLIENT;
}

export function recordFailure(client: string, now = Date.now()): void {
  failures.push({ client, at: now });
}
