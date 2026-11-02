import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { dayKey } from '$lib/dailyEndgame';
import { getUserFromRequest } from '$lib/server/auth';
import { dailyStreakStats } from '$lib/server/dailyEndgame';
import { checkRateLimit } from '$lib/server/rateLimit';

const NO_STORE = { 'cache-control': 'no-store' } as const;

export const GET: RequestHandler = async ({ request, getClientAddress }) => {
  const user = await getUserFromRequest(request);
  if (!user) return json({ error: 'unauthorized' }, { status: 401, headers: NO_STORE });
  if (!checkRateLimit(`daily-stats:${user.id}:${getClientAddress()}`, 120, 60 * 60_000)) {
    return json({ error: 'rate_limited' }, { status: 429, headers: NO_STORE });
  }
  try {
    return json(await dailyStreakStats(user.id, dayKey()), { headers: NO_STORE });
  } catch (cause) {
    console.error('[daily-stats] read failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'daily_stats_unavailable' }, { status: 503, headers: NO_STORE });
  }
};
