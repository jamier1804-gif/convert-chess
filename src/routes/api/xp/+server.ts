// POST /api/xp
//
// Computes the user's total XP, level progression, and achievement status.
// Auth required.
//
// The client sends a snapshot of localStorage-derived stats in the body
// (drills, mode counts, login streak, etc.). The server queries DB-side
// state (diagnoses, game reviews, daily puzzle solves) and combines both
// to produce a single XP total. Recomputation is idempotent — same state
// always yields the same XP — so we don't need an event log.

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

let warnedMissingXpTotalColumn = false;

interface ClientStats {
  completedDrills?:       number;
  practiceDrills?:        number;
  sobCorrect?:            number;
  tdCorrect?:             number;
  peFullyCorrect?:        number;
  sobBestStreak?:         number;
  tdBestStreak?:          number;
  peBestStreak?:          number;
  countdownBestTotal?:    number;
  countdownBestMax?:      number;
  mixedCountdownBest?:    number;
  loginStreak?:           number;
  completedCourseIds?:    string[];
}

function asNumber(n: unknown): number {
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const body = (await request.json().catch(() => ({}))) as ClientStats;

  // Server-side counts. Each query is small (count head) so this fans out
  // cheaply.
  const [diagRes, reviewRes, puzzleRes, profRes] = await Promise.all([
    supabase.from('diagnosis_games').select('id', { count: 'exact', head: true })
      .eq('user_id', user.id).not('analysed_at', 'is', null),
    supabase.from('analyzed_games').select('user_id', { count: 'exact', head: true })
      .eq('user_id', user.id),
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
    diagnosesRun:          diagRes.count ?? 0,
    gameReviewsDone:       reviewRes.count ?? 0,
    dailyPuzzleSolves:     puzzleRes.count ?? 0,
    dailyPuzzleStreak:     puzzleStreak,
    completedDrills:       asNumber(body.completedDrills),
    practiceDrills:        asNumber(body.practiceDrills),
    sobCorrect:            asNumber(body.sobCorrect),
    tdCorrect:             asNumber(body.tdCorrect),
    peFullyCorrect:        asNumber(body.peFullyCorrect),
    sobBestStreak:         asNumber(body.sobBestStreak),
    tdBestStreak:          asNumber(body.tdBestStreak),
    peBestStreak:          asNumber(body.peBestStreak),
    countdownBestTotal:    asNumber(body.countdownBestTotal),
    countdownBestMax:      asNumber(body.countdownBestMax),
    mixedCountdownBest:    asNumber(body.mixedCountdownBest),
    loginStreak:           asNumber(body.loginStreak),
    chessAccountLinked:    !!profRes.data?.linked_username,
    // Filter to stable string IDs only — defensive against malformed input.
    completedCourseIds:    Array.isArray(body.completedCourseIds)
      ? body.completedCourseIds.filter((s): s is string => typeof s === 'string').slice(0, 50)
      : [],
  };

  const result = computeXp(stats);

  // Fire-and-forget: cache the total XP back on the user's profile so the
  // leaderboard can read it cheaply (instead of recomputing 50 users'
  // stats on every render). The write failing is harmless — the next
  // profile visit fixes it.
  void supabase
    .from('profiles')
    .update({ xp_total: result.totalXp })
    .eq('user_id', user.id)
    .then(({ error }) => {
      if (!error) return;
      if (/xp_total.*(?:column|schema cache)|(?:column|schema cache).*xp_total/i.test(error.message)) {
        if (!warnedMissingXpTotalColumn) {
          warnedMissingXpTotalColumn = true;
          console.warn('[xp] profiles.xp_total is not migrated; run supabase/profiles_xp_total.sql. XP calculation still succeeded.');
        }
        return;
      }
      console.warn('[xp] xp_total cache write failed:', error.message);
    });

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
