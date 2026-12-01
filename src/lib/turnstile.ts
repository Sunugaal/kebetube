/**
 * Cloudflare Turnstile (anti-robot check of the submission form). Off unless both keys are set.
 * The visitor's IP is never sent: the parameter is optional.
 */
const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
export const TURNSTILE_ACTION = 'submit-video';

function keys(): { siteKey: string; secret: string } | null {
  const siteKey = process.env.TURNSTILE_SITE_KEY?.trim();
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (siteKey && secret) return { siteKey, secret };
  if (siteKey || secret) console.error('Turnstile ignoré : il faut TURNSTILE_SITE_KEY et TURNSTILE_SECRET_KEY.');
  return null;
}

export function turnstileSiteKey(): string | null {
  return keys()?.siteKey ?? null;
}

export type TurnstileResult = 'ok' | 'refused' | 'unavailable';

export async function verifyTurnstile(token: unknown): Promise<TurnstileResult> {
  const config = keys();
  if (!config) return 'ok';
  if (typeof token !== 'string' || !token || token.length > 2048) return 'refused';
  try {
    const res = await fetch(VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: config.secret, response: token }),
      signal: AbortSignal.timeout(8000),
    });
    const body = (await res.json()) as { success?: boolean; action?: string; 'error-codes'?: string[] };
    if (body.success) return !body.action || body.action === TURNSTILE_ACTION ? 'ok' : 'refused';
    const codes = body['error-codes'] ?? [];
    // A wrong secret or a Cloudflare failure is our problem, not the visitor's.
    if (codes.some((c) => c.endsWith('input-secret') || c === 'internal-error')) {
      console.error(`Turnstile : ${codes.join(', ')}`);
      return 'unavailable';
    }
    return 'refused';
  } catch (err) {
    console.error('Turnstile injoignable :', err instanceof Error ? err.message : String(err));
    return 'unavailable';
  }
}
