/**
 * Weekly health check: pure functions, shared with the n8n Code node like scripts/collecte/core.mjs
 * (no import, plain JavaScript).
 */

/**
 * Only YouTube can be checked: TikTok's oEmbed answers 200 even for videos that do not exist.
 * 404 = deleted, 401/403 = private or not embeddable. Anything else (429, 5xx, network) proves nothing.
 */
export function classify(statusCode) {
  if (statusCode === 200) return 'alive';
  if (statusCode === 404 || statusCode === 401 || statusCode === 403) return 'dead';
  return 'unknown';
}

/**
 * checks: [{ id, title, statusCode }]. Returns the videos to hide.
 * Too many dead links at once means YouTube blocks us, not that the catalogue died: throw instead.
 */
export function deadVideos(checks) {
  const dead = checks.filter((c) => classify(c.statusCode) === 'dead');
  const alive = checks.filter((c) => classify(c.statusCode) === 'alive');
  if (checks.length > 0 && alive.length === 0) {
    throw new Error(`Santé : aucune des ${checks.length} vidéos ne répond, contrôle abandonné.`);
  }
  if (dead.length > Math.max(3, checks.length * 0.25)) {
    throw new Error(`Santé : ${dead.length} vidéos mortes sur ${checks.length}, contrôle abandonné.`);
  }
  return dead.map((c) => ({
    id: c.id,
    body: { status: 'hidden', moderationReason: `Santé auto : oEmbed YouTube ${c.statusCode} (supprimée, privée ou non intégrable)` },
  }));
}
