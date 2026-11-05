import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { VALID_ARCADE_MODES } from '$lib/server/arcadeToken';
import { safePublicProfileName } from '$lib/profile/namePolicy';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function periodStart(period: string): string | null {
  const now = new Date();
  if (period === 'daily') {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    return d.toISOString();
  }
  if (period === 'weekly') {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - 7);
    return d.toISOString();
  }
  return null; // all time
}

export const GET: RequestHandler = async ({ url }) => {
  const mode = url.searchParams.get('mode') ?? '';
  const period = url.searchParams.get('period') ?? 'weekly';
  const requestingUserId = url.searchParams.get('userId') ?? '';

  if (!VALID_ARCADE_MODES.has(mode)) {
    return json({ error: 'Invalid mode' }, { status: 400 });
  }

  let query = supabase
    .from('arcade_scores')
    .select('user_id, username, avatar_piece, score, accuracy, best_combo, created_at')
    .eq('mode', mode === 'safe-or-blunder' ? 'safe-or-blunder-five' : mode)
    .order('score', { ascending: false })
    .limit(2000);

  const start = periodStart(period);
  if (start) query = query.gte('created_at', start);

  const { data, error } = await query;
  if (error) {
    console.error('Arcade leaderboard fetch error:', error);
    return json({ error: error.message }, { status: 500 });
  }

  // Visibility is private by default. Filter server-side as well as in RLS so
  // old rows disappear immediately when someone turns sharing off.
  const userIds = [...new Set((data ?? []).map((row) => row.user_id))];
  const { data: visibleProfiles } = userIds.length
    ? await supabase
        .from('profiles')
        .select('user_id, username, avatar_piece')
        .in('user_id', userIds)
        .eq('leaderboard_opt_in', true)
    : { data: [] as { user_id: string; username: string | null; avatar_piece: string | null }[] };
  const visibleIds = new Set((visibleProfiles ?? []).map((row) => row.user_id));
  // arcade_scores.username/avatar_piece are a snapshot taken at submission
  // time — a since-changed profile (new avatar piece, renamed) would
  // otherwise keep showing the old value on the leaderboard until the user
  // beats their own high score again. Overlay the live profile values so
  // the leaderboard always reflects what's on the user's profile now.
  const liveProfileById = new Map((visibleProfiles ?? []).map((row) => [row.user_id, row]));

  // Best score per opted-in user (prefer newer rows on ties so fresh accuracy shows).
  const bestPerUser = new Map<string, typeof data[0]>();
  for (const row of data ?? []) {
    if (!visibleIds.has(row.user_id)) continue;
    const existing = bestPerUser.get(row.user_id);
    if (!existing || row.score > existing.score) bestPerUser.set(row.user_id, row);
  }

  const ranked = Array.from(bestPerUser.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 50)
    .map((entry, i) => {
      const live = liveProfileById.get(entry.user_id);
      return {
        ...entry,
        username: safePublicProfileName(live?.username ?? entry.username),
        avatar_piece: live?.avatar_piece ?? entry.avatar_piece,
        rank: i + 1,
      };
    });

  // Requesting user's rank + best, even if outside the top 50.
  let userRank: number | null = null;
  let userBest: number | null = null;
  if (requestingUserId) {
    const userEntry = bestPerUser.get(requestingUserId);
    if (userEntry) {
      userBest = userEntry.score;
      const allSorted = Array.from(bestPerUser.values()).sort((a, b) => b.score - a.score);
      userRank = allSorted.findIndex((e) => e.user_id === requestingUserId) + 1;
    }
  }

  return json({ entries: ranked, userRank, userBest, total: bestPerUser.size });
};
