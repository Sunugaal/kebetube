import { timingSafeEqual } from 'node:crypto';
import type { NextRequest } from 'next/server';

export function isAuthorizedApiRequest(req: NextRequest): boolean {
  const expected = process.env.KEBETUBE_API_KEY?.trim();
  if (!expected) return false;
  const auth = req.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : req.headers.get('x-kebetube-key')?.trim() || '';
  if (!token) return false;

  const a = Buffer.from(token, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
