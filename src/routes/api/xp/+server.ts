// POST /api/xp
//
// Computes the user's achievement status (earned/progress/goal per
// achievement). Auth required.
//
// The client sends a snapshot of localStorage-derived stats in the body
// (drills, mode counts, login streak, etc.). The server queries DB-side
// state (daily puzzle solves) and combines both to score achievements.
// Recomputation is idempotent — same state always yields the same result —
// so we don't need an event log.

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireUser } from '$lib/server/auth';
import { computeXp, type UserStats } from '$lib/server/xp';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

interface ClientStats {
  sobCorrect?:            number;
  sobBestStreak?:         number;
  countdownBestMax?:      number;
  mixedCountdownBest?:    number;
  loginStreak?:           number;
}

function asNumber(n: unknown): number {
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const body = (await request.json().catch(() => ({}))) as ClientStats;

  // Server-side counts. Each query is small (count head) so this fans out
  // cheaply.
  const [puzzleRes, profRes] = await Promise.all([
    supabase.from('daily_puzzle_solves').select('user_id', { count: 'exact', head: true })
      .eq('user_id', user.id),
    supabase.from('profiles').select('linked_username').eq('user_id', user.id).maybeSingle(),
  ]);

  // Daily-puzzle current streak: fetch recent solve dates and reuse the
  // same logic as the streak endpoint (today-or-yesterday + consecutive
  // walk). We do it inline here to avoid an extra HTTP hop.
  const { data: recentSolves } = await supabase
    .from('daily_puzzle_solves')
    .select('puzzle_date')
    .eq('user_id', user.id)
    .order('puzzle_date', { ascending: false })
    .limit(60);
  const puzzleStreak = computePuzzleStreak((recentSolves ?? []).map(r => r.puzzle_date as string));

  const stats: UserStats = {
    dailyPuzzleSolves:     puzzleRes.count ?? 0,
    dailyPuzzleStreak:     puzzleStreak,
    sobCorrect:            asNumber(body.sobCorrect),
    sobBestStreak:         asNumber(body.sobBestStreak),
    countdownBestMax:      asNumber(body.countdownBestMax),
    mixedCountdownBest:    asNumber(body.mixedCountdownBest),
    loginStreak:           asNumber(body.loginStreak),
    chessAccountLinked:    !!profRes.data?.linked_username,
  };

  const result = computeXp(stats);

  return json(result);
};

function todayUtc(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

function ymdMinusOne(ymd: string): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

function computePuzzleStreak(solveDates: string[]): number {
  if (solveDates.length === 0) return 0;
  const today = todayUtc();
  const yesterday = ymdMinusOne(today);
  if (solveDates[0] !== today && solveDates[0] !== yesterday) return 0;
  let streak = 1;
  let cursor = solveDates[0];
  for (let i = 1; i < solveDates.length; i++) {
    const expected = ymdMinusOne(cursor);
    if (solveDates[i] === expected) { streak++; cursor = solveDates[i]; }
    else break;
  }
  return streak;
}
