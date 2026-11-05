import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { VALID_ARCADE_MODES } from '$lib/server/arcadeToken';
import { safePublicProfileName } from '$lib/profile/namePolicy';

// Public profile lookup — no auth required. Service role bypasses RLS (the
// `profiles` table only allows a user to SELECT their own row), so this
// handler is the enforcement boundary: it must ONLY ever select and return
// the allowlisted public columns below. Never add tier, subscription_*,
// lemonsqueezy_*, lifetime_*_used, or linked_* (Lichess/Chess.com account
// link) fields here — those are private account/billing details.
const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const PUBLIC_COLUMNS = 'username, avatar_piece, custom_avatar_url, member_since, leaderboard_opt_in';

export const GET: RequestHandler = async ({ params }) => {
  const userId = params.userId;
  if (!userId) return json({ error: 'Missing userId' }, { status: 400 });

  const { data: profile, error: profileErr } = await supabase
    .from('profiles')
    .select(PUBLIC_COLUMNS)
    .eq('user_id', userId)
    .maybeSingle();

  if (profileErr) return json({ error: profileErr.message }, { status: 500 });
  if (!profile) return json({ error: 'Not found' }, { status: 404 });
  if (profile.leaderboard_opt_in !== true) return json({ error: 'Not found' }, { status: 404 });

  // Do not expose the internal visibility flag in the public response.
  const { leaderboard_opt_in: _visibility, ...profileFields } = profile;
  const publicProfile = { ...profileFields, username: safePublicProfileName(profileFields.username) };

  // Best score per arcade mode this player has posted — same public data the
  // leaderboards already show, just pivoted to "one player, every mode".
  const { data: scores } = await supabase
    .from('arcade_scores')
    .select('mode, score, accuracy, best_combo, created_at')
    .eq('user_id', userId)
    .order('score', { ascending: false });

  const bestByMode: Record<string, { score: number; accuracy: number | null; best_combo: number | null }> = {};
  for (const row of scores ?? []) {
    // Five-position runs have their own comparable scoreboard; keep the
    // historical ten-position scores in storage without mixing them in.
    if (row.mode === 'safe-or-blunder') continue;
    const mode = row.mode === 'safe-or-blunder-five' ? 'safe-or-blunder' : row.mode;
    if (!VALID_ARCADE_MODES.has(mode)) continue;
    const existing = bestByMode[mode];
    if (!existing || row.score > existing.score) {
      bestByMode[mode] = { score: row.score, accuracy: row.accuracy, best_combo: row.best_combo };
    }
  }

  return json({ profile: publicProfile, bestByMode });
};
