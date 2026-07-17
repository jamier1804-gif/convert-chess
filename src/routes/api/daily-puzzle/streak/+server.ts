// Per-user daily puzzle streak.
//
// GET  /api/daily-puzzle/streak               → { streak, lastSolvedDate }
// POST /api/daily-puzzle/streak  { date }     → records the solve, returns new streak
//
// Streak = number of consecutive UTC days a user has solved the puzzle,
// ending today or yesterday. Skipping a day breaks the streak; the next
// solve restarts at 1. The global aggregate (`daily_puzzle_stats`) is still
// handled by /api/daily-puzzle — this endpoint owns per-user history only.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireUser } from '$lib/server/auth';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function todayUtc(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

function ymdMinusOne(ymd: string): string {
  // Anchor parsing at midnight UTC so DST jumps don't shift the date.
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

// Given solve dates sorted DESC and today's UTC date, count consecutive
// days ending at today OR yesterday. Anything older = streak is broken,
// and the most recent solve doesn't count toward a fresh streak until the
// user solves again today.
function computeStreak(solveDates: string[], today: string): number {
  if (solveDates.length === 0) return 0;
  const yesterday = ymdMinusOne(today);
  if (solveDates[0] !== today && solveDates[0] !== yesterday) return 0;

  let streak = 1;
  let cursor = solveDates[0];
  for (let i = 1; i < solveDates.length; i++) {
    const expected = ymdMinusOne(cursor);
    if (solveDates[i] === expected) {
      streak++;
      cursor = solveDates[i];
    } else {
      break;
    }
  }
  return streak;
}

// Pull enough recent rows to compute any plausible streak (a 200-day
// streak would still fit). Going wider is cheap thanks to the user-scoped
// DESC index.
async function fetchStreak(userId: string): Promise<{ streak: number; lastSolvedDate: string | null }> {
  const { data, error: readErr } = await supabase
    .from('daily_puzzle_solves')
    .select('puzzle_date')
    .eq('user_id', userId)
    .order('puzzle_date', { ascending: false })
    .limit(400);
  if (readErr) throw error(500, `streak read: ${readErr.message}`);

  const dates = (data ?? []).map(r => r.puzzle_date as string);
  return {
    streak: computeStreak(dates, todayUtc()),
    lastSolvedDate: dates[0] ?? null,
  };
}

export const GET: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  return json(await fetchStreak(user.id));
};

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const body = await request.json().catch(() => null);
  const date = body?.date as string | undefined;
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw error(400, 'date (YYYY-MM-DD) required');
  }
  // first_try = solved with no wrong move and no hint. Optional (older clients omit).
  const firstTry = body?.firstTry === true;

  // Idempotent AND non-downgrading: the FIRST solve of the day wins. Using
  // ignoreDuplicates (INSERT ... ON CONFLICT DO NOTHING) means a later re-solve —
  // possibly with a hint — can never flip an earned first_try back to false.
  const { error: insErr } = await supabase
    .from('daily_puzzle_solves')
    .upsert(
      { user_id: user.id, puzzle_date: date, first_try: firstTry },
      { onConflict: 'user_id,puzzle_date', ignoreDuplicates: true },
    );
  if (insErr) throw error(500, `solve insert: ${insErr.message}`);

  return json(await fetchStreak(user.id));
};
