import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$env/static/public';
import { VALID_ARCADE_MODES } from '$lib/server/arcadeToken';

const supabase = createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY);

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
    .eq('mode', mode)
    .order('score', { ascending: false })
    .limit(2000);

  const start = periodStart(period);
  if (start) query = query.gte('created_at', start);

  const { data, error } = await query;
  if (error) {
    console.error('Arcade leaderboard fetch error:', error);
    return json({ error: error.message }, { status: 500 });
  }

  // Best score per user (prefer newer rows on ties so fresh accuracy shows).
  const bestPerUser = new Map<string, typeof data[0]>();
  for (const row of data ?? []) {
    const existing = bestPerUser.get(row.user_id);
    if (!existing || row.score > existing.score) bestPerUser.set(row.user_id, row);
  }

  const ranked = Array.from(bestPerUser.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 50)
    .map((entry, i) => ({ ...entry, rank: i + 1 }));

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
