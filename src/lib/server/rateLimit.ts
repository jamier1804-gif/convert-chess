// Minimal in-memory sliding-window rate limiter.
//
// Good enough for a single-instance deployment (which is what we run) to
// stop one IP from hammering an endpoint. It resets on redeploy/restart and
// doesn't share state across instances — if we ever scale to multiple
// instances this needs to move to Supabase/Redis, same as `quotas.ts`.

const hits = new Map<string, number[]>();

/**
 * Returns true if `key` is still within `limit` calls per `windowMs`,
 * and records this call. Returns false (caller should reject) once the
 * window is full.
 */
export function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const cutoff = now - windowMs;
  const existing = (hits.get(key) ?? []).filter((t) => t > cutoff);
  if (existing.length >= limit) {
    hits.set(key, existing);
    return false;
  }
  existing.push(now);
  hits.set(key, existing);

  // Opportunistic cleanup so the map doesn't grow forever across many
  // distinct IPs — cheap, and only runs on the rare cache-miss path.
  if (hits.size > 5000) {
    for (const [k, times] of hits) {
      if (!times.some((t) => t > cutoff)) hits.delete(k);
    }
  }
  return true;
}
