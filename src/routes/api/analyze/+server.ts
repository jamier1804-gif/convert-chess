// POST /api/analyze  { username, platform }  → endgame diagnosis + replay list.
//
// Powers the homepage "connect your account" flow. Runs the whole pipeline
// server-side (Lichess's export API needs a User-Agent browsers can't set;
// Chess.com is CORS-open but we keep both on one path). NO auth required —
// the username is public data and the value is the diagnosis, not anything
// account-bound; a signed-out guest gets the exact same diagnosis a signed-in
// free user does.
//
// A bearer token, when present, upgrades two things: how many of the pulled
// games become sweep candidates (ANALYZE_GAME_LIMIT), and which CATEGORIES
// of candidate those are (scopeSweepCandidatesForTier — the real free/
// Premium enforcement boundary, see its doc comment in $lib/import).
//
// The diagnosis verdict itself (loss rates, weak spot) is already
// full-depth for everyone; this only scopes the explanation content behind it.

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { analyzeAccount, scopeSweepCandidatesForTier, sliceSweepCandidates } from '$lib/import';
import type { AccountAnalysis } from '$lib/import';
import type { Platform } from '$lib/import/types';
import { getUserFromRequest } from '$lib/server/auth';
import { getEffectiveTier, ANALYZE_GAME_LIMIT, ANALYZE_GAME_LIMIT_MAX } from '$lib/server/quotas';
import { getCachedAnalysis, setCachedAnalysis } from '$lib/server/analyzeCache';
import { checkRateLimit } from '$lib/server/rateLimit';

// Lichess: 2–30 [a-zA-Z0-9_-]. Chess.com: 3–25, letters/digits/_/-. Union.
const USERNAME_RE = /^[a-zA-Z0-9_-]{2,30}$/;

// Per-IP: this endpoint is intentionally auth-free, so IP is the only knob
// we have. Generous enough for a real user retrying/switching platforms,
// tight enough to stop a script from hammering Lichess/Chess.com through us.
const RATE_LIMIT = 8;
const RATE_WINDOW_MS = 5 * 60 * 1000;

// Dedupes concurrent cache misses for the same platform+username — without
// this, N requests landing before the first one finishes (and writes the
// cache) each independently ran the full pull-and-diagnose pipeline. Every
// caller after the first just awaits the same in-flight promise instead.
const inFlight = new Map<string, Promise<AccountAnalysis>>();

async function analyzeWithDedupe(username: string, platform: Platform, normalizedUsername: string) {
  const key = `${platform}:${normalizedUsername}`;
  const existing = inFlight.get(key);
  if (existing) return existing;

  const promise = (async () => {
    const cached = await getCachedAnalysis(platform, normalizedUsername);
    if (cached) return cached;
    const fresh = await analyzeAccount(username, { platform, limit: ANALYZE_GAME_LIMIT_MAX });
    await setCachedAnalysis(platform, normalizedUsername, fresh);
    return fresh;
  })();
  inFlight.set(key, promise);
  try {
    return await promise;
  } finally {
    inFlight.delete(key);
  }
}

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  const body = await request.json().catch(() => null);
  const username = typeof body?.username === 'string' ? body.username.trim() : '';
  const platform: Platform = body?.platform === 'chesscom' ? 'chesscom' : 'lichess';

  if (!USERNAME_RE.test(username)) {
    return json({ error: 'bad_username' }, { status: 400 });
  }

  let ip = 'unknown';
  try { ip = getClientAddress(); } catch { /* platform doesn't expose it (e.g. some test harnesses) */ }
  if (!checkRateLimit(ip, RATE_LIMIT, RATE_WINDOW_MS)) {
    return json({ error: 'rate_limited', message: 'Too many analyses from this connection — try again in a few minutes.' }, { status: 429 });
  }

  // Optional — a missing/invalid token just means "anonymous", never a 401.
  // This endpoint must keep working with zero friction for signed-out guests.
  const user = await getUserFromRequest(request);
  const tier = await getEffectiveTier(user?.id ?? null);
  const normalizedUsername = username.toLowerCase();

  try {
    const result = await analyzeWithDedupe(username, platform, normalizedUsername);
    const sliced = sliceSweepCandidates(result, ANALYZE_GAME_LIMIT[tier]);
    return json(scopeSweepCandidatesForTier(sliced, tier));
  } catch (e: any) {
    const message: string = e?.message ?? 'Analysis failed';
    const code = /not found/i.test(message) ? 'user_not_found'
      : /rate limit/i.test(message) ? 'rate_limited'
      : 'fetch_failed';
    const status = code === 'user_not_found' ? 404 : code === 'rate_limited' ? 429 : 502;
    return json({ error: code, message }, { status });
  }
};
