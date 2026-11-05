import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { parseAndVerify, redeemArcadeToken, VALID_ARCADE_MODES, MODE_MAX_SCORE } from '$lib/server/arcadeToken';
import { requireUser } from '$lib/server/auth';
import { verifyRun } from '$lib/server/arcade/verifyRun';
import { grant, rewardKeys } from '$lib/server/journeyRewards';
import { acceptLocalDate } from '$lib/journey/rewards';
import { verifyContext } from '$lib/server/arcade/context';
import { safePublicProfileName } from '$lib/profile/namePolicy';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// POST /api/arcade/score { mode, sessionToken, log } → { ok, published, score }
//
// The score is computed here from the run log (see
// $lib/server/arcade/verifyRun.ts), never taken from the client. The
// single-use session token ties the log to one run this user actually
// started, and its issue time is the server's own clock for that run.
export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const body = await request.json().catch(() => null);
  const { mode, sessionToken, log } = body ?? {};

  if (!VALID_ARCADE_MODES.has(mode)) {
    return json({ error: 'Invalid mode' }, { status: 400 });
  }

  const session = typeof sessionToken === 'string' ? parseAndVerify(sessionToken, mode, user.id) : null;
  // Redeem before verifying, so one token can't be used to probe the
  // verifier with several different logs.
  if (!session || !(await redeemArcadeToken(sessionToken, mode, user.id))) {
    return json({ error: 'Invalid, expired, or already-used session' }, { status: 403 });
  }

  const result = await verifyRun(mode, log, verifyContext(session.iat));
  if (!result.ok) {
    console.warn(`[arcade-score] rejected ${mode} run for ${user.id}: ${result.reason}`);
    return json({ error: 'Run could not be verified', reason: result.reason }, { status: 422 });
  }

  const score = Math.min(result.score, MODE_MAX_SCORE[mode] ?? 100000);
  if (score <= 0) return json({ ok: true, published: false, score: 0 });

  // A verified run is real training: it keeps the journey streak alive (no XP).
  const localDate = acceptLocalDate(body?.localDate);
  if (localDate) {
    await grant(user.id, [{ key: rewardKeys.day(localDate), kind: 'day', amount: 0, localDate }])
      .catch((cause) => console.warn('[arcade-score] active day not recorded:', cause instanceof Error ? cause.message : cause));
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('leaderboard_opt_in, username, avatar_piece')
    .eq('user_id', user.id)
    .maybeSingle();
  if (profile?.leaderboard_opt_in !== true) {
    return json({ ok: true, published: false, score });
  }

  const { error } = await supabase.from('arcade_scores').insert({
    user_id: user.id,
    mode: mode === 'safe-or-blunder' && log?.format === 'five' ? 'safe-or-blunder-five' : mode,
    username: safePublicProfileName(profile.username),
    avatar_piece: profile.avatar_piece ?? '♟',
    score,
    accuracy: result.accuracy,
    best_combo: result.bestCombo,
  });

  if (error) {
    console.error('Arcade score insert error:', error);
    return json({ error: error.message }, { status: 500 });
  }

  return json({ ok: true, published: true, score });
};
