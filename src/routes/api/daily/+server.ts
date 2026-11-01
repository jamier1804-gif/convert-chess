import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { checkRateLimit } from '$lib/server/rateLimit';
import { guestHash } from '$lib/server/levelExams';
import { dailyState, startDailyExam } from '$lib/server/dailyEndgame';
import { dayKey } from '$lib/dailyEndgame';

// GET  /api/daily: today's Daily Endgame for this player: not started,
//                  in progress (with the board to resume) or done (with the result).
// POST /api/daily: start today's attempt (or get the one already started).
// One attempt a day: the server keeps it, so a reload can't be a retry.

const NO_STORE = { 'cache-control': 'no-store' } as const;

export const GET: RequestHandler = async ({ request, cookies, getClientAddress }) => {
  const user = await getUserFromRequest(request);
  if (!checkRateLimit(`daily-read:${user?.id ?? getClientAddress()}`, 120, 60 * 60_000)) return json({ error: 'rate_limited' }, { status: 429 });
  const owner = { userId: user?.id ?? null, guestHash: user ? null : guestHash(cookies, false) };
  try {
    return json({ ...(await dailyState(owner, dayKey())), signedIn: !!user }, { headers: NO_STORE });
  } catch (cause) {
    console.error('[daily] read failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'daily_unavailable' }, { status: 503 });
  }
};

export const POST: RequestHandler = async ({ request, cookies, getClientAddress }) => {
  const user = await getUserFromRequest(request);
  if (!checkRateLimit(`daily-start:${user?.id ?? getClientAddress()}`, 30, 60 * 60_000)) return json({ error: 'rate_limited' }, { status: 429 });
  const owner = { userId: user?.id ?? null, guestHash: user ? null : guestHash(cookies, true) };
  try {
    const day = dayKey();
    await startDailyExam(owner, day);
    // The state is the attempt just started, one still open, or (if today's is already finished) its result.
    return json({ ...(await dailyState(owner, day)), signedIn: !!user }, { headers: NO_STORE });
  } catch (cause) {
    console.error('[daily] start failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'daily_unavailable' }, { status: 503 });
  }
};
