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
import { analyzeAccount, scopeSweepCandidatesForTier } from '$lib/import';
import type { Platform } from '$lib/import/types';
import { getUserFromRequest } from '$lib/server/auth';
import { getEffectiveTier, ANALYZE_GAME_LIMIT } from '$lib/server/quotas';

// Lichess: 2–30 [a-zA-Z0-9_-]. Chess.com: 3–25, letters/digits/_/-. Union.
const USERNAME_RE = /^[a-zA-Z0-9_-]{2,30}$/;

export const POST: RequestHandler = async ({ request }) => {
  const body = await request.json().catch(() => null);
  const username = typeof body?.username === 'string' ? body.username.trim() : '';
  const platform: Platform = body?.platform === 'chesscom' ? 'chesscom' : 'lichess';

  if (!USERNAME_RE.test(username)) {
    return json({ error: 'bad_username' }, { status: 400 });
  }

  // Optional — a missing/invalid token just means "anonymous", never a 401.
  // This endpoint must keep working with zero friction for signed-out guests.
  const user = await getUserFromRequest(request);
  const tier = await getEffectiveTier(user?.id ?? null);
  const limit = ANALYZE_GAME_LIMIT[tier];

  try {
    const result = await analyzeAccount(username, { platform, limit });
    return json(scopeSweepCandidatesForTier(result, tier));
  } catch (e: any) {
    const message: string = e?.message ?? 'Analysis failed';
    const code = /not found/i.test(message) ? 'user_not_found'
      : /rate limit/i.test(message) ? 'rate_limited'
      : 'fetch_failed';
    const status = code === 'user_not_found' ? 404 : code === 'rate_limited' ? 429 : 502;
    return json({ error: code, message }, { status });
  }
};
