import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { redeemArcadeToken, VALID_ARCADE_MODES, MODE_MAX_SCORE } from '$lib/server/arcadeToken';
import { requireUser } from '$lib/server/auth';
import { safePublicProfileName } from '$lib/profile/namePolicy';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// KNOWN LIMITATION, accepted for beta scale: the score itself is still
// entirely client-supplied. The single-use session token (arcadeToken.ts)
// closes the REPLAY hole — a token can no longer be resubmitted with a
// different score — but nothing stops a client from requesting a fresh
// legitimate session and immediately submitting MODE_MAX_SCORE on it, over
// and over. That's bounded (can't exceed the ceiling, can't be replayed)
// but not cheat-resistant. Closing it for real means each mode emitting
// server-verifiable per-round events (move/puzzle outcomes) that the
// server replays to compute the score itself, instead of trusting a final
// number — a real redesign across all 5 modes, not a quick patch. Fine to
// defer while the leaderboard is beta-scale; revisit if it becomes a
// competitive/reward-bearing feature people have a reason to grind.
export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const { mode, score, accuracy, bestCombo, sessionToken } = await request.json();

  if (!VALID_ARCADE_MODES.has(mode)) {
    return json({ error: 'Invalid mode' }, { status: 400 });
  }
  if (typeof score !== 'number') {
    return json({ error: 'Invalid payload' }, { status: 400 });
  }

  const max = MODE_MAX_SCORE[mode] ?? 100000;
  if (!Number.isInteger(score) || score < 0 || score > max) {
    return json({ error: 'Score out of range' }, { status: 400 });
  }

  if (!sessionToken || !(await redeemArcadeToken(sessionToken, mode, user.id))) {
    return json({ error: 'Invalid, expired, or already-used session' }, { status: 403 });
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('leaderboard_opt_in, username, avatar_piece')
    .eq('user_id', user.id)
    .maybeSingle();
  if (profile?.leaderboard_opt_in !== true) {
    return json({ ok: true, published: false });
  }

  const { error } = await supabase.from('arcade_scores').insert({
    user_id: user.id,
    mode,
    username: safePublicProfileName(profile.username),
    avatar_piece: profile.avatar_piece ?? '♟',
    score,
    accuracy: typeof accuracy === 'number' ? Math.max(0, Math.min(100, Math.round(accuracy))) : null,
    best_combo: typeof bestCombo === 'number' ? Math.max(0, Math.round(bestCombo)) : null,
  });

  if (error) {
    console.error('Arcade score insert error:', error);
    return json({ error: error.message }, { status: 500 });
  }

  return json({ ok: true, published: true });
};
