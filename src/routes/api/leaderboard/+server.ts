import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$env/static/public';
import { progressForXp } from '$lib/server/xp';

const supabase = createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY);

function periodStart(period: string): string | null {
  const now = new Date();
  if (period === 'daily') {
    // Start of today (midnight UTC)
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
  const period = url.searchParams.get('period') ?? 'alltime';
  const requestingUserId = url.searchParams.get('userId') ?? '';
  const courseId = url.searchParams.get('courseId') ?? '';

  let query = supabase
    .from('countdown_scores')
    .select('user_id, username, avatar_piece, course_id, time_limit, score, accuracy, avg_time_secs, created_at')
    .order('score', { ascending: false })
    .limit(2000);

  const start = periodStart(period);
  if (start) query = query.gte('created_at', start);
  if (courseId) query = query.eq('course_id', courseId);

  const { data, error } = await query;

  if (error) {
    console.error('Leaderboard fetch error:', error);
    return json({ error: error.message }, { status: 500 });
  }

  // Deduplicate: best score per user (prefer newer rows when score ties, so fresh accuracy data shows)
  const bestPerUser = new Map<string, typeof data[0]>();
  for (const row of data ?? []) {
    const existing = bestPerUser.get(row.user_id);
    if (!existing || row.score > existing.score || (row.score === existing.score && row.accuracy != null && existing.accuracy == null)) {
      bestPerUser.set(row.user_id, row);
    }
  }

  const ranked = Array.from(bestPerUser.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 50)
    .map((entry, i) => ({ ...entry, rank: i + 1 }));

  // Look up each ranked user's cached XP total and derive their level.
  // Single batched query — far cheaper than per-row joins. Users without a
  // profile row (or with no XP yet) default to Level 1.
  const userIds = ranked.map(r => r.user_id);
  const levelByUser = new Map<string, number>();
  if (userIds.length > 0) {
    const { data: profileRows } = await supabase
      .from('profiles')
      .select('user_id, xp_total')
      .in('user_id', userIds);
    for (const row of profileRows ?? []) {
      const xp = (row as { xp_total: number | null }).xp_total ?? 0;
      levelByUser.set(row.user_id as string, progressForXp(xp).level);
    }
  }

  // Attach `level` to each ranked entry.
  const rankedWithLevel = ranked.map(e => ({
    ...e,
    level: levelByUser.get(e.user_id) ?? 1,
  }));

  // Find requesting user's rank + best (even if not in top 50)
  let userRank: number | null = null;
  let userBest: number | null = null;

  if (requestingUserId) {
    const userEntry = bestPerUser.get(requestingUserId);
    if (userEntry) {
      userBest = userEntry.score;
      const allSorted = Array.from(bestPerUser.values()).sort((a, b) => b.score - a.score);
      userRank = allSorted.findIndex(e => e.user_id === requestingUserId) + 1;
    }
  }

  return json({ entries: rankedWithLevel, userRank, userBest, total: bestPerUser.size });
}
