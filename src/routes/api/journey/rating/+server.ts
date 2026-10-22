import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { enforceQuota, periodResetAt, weekKey } from '$lib/server/quotas';
import { checkRateLimit } from '$lib/server/rateLimit';
import { guestHash, sessionsStartedThisWeek, startRatingTest } from '$lib/server/levelExams';
import { NotEnoughPositionsError } from '$lib/exam';
import { serverStartRating } from '$lib/server/ratingStart';
import { FREE_RATING_TESTS_PER_WEEK } from '$lib/limits';

// POST /api/journey/rating — start an adaptive Endgame Rating Test,
// beginning near the player's current estimate, which the server works out
// from what it has stored (serverStartRating). Any `startRating` in the body
// (older clients sent one) is ignored: trusting it let a forged value pick
// the tier the test starts at. Free accounts and guests get
// one test per ISO week (see limits.ts); Premium is unlimited. It shares the
// `level_exam` quota.
export const POST: RequestHandler = async ({ request, cookies, getClientAddress }) => {
  await request.json().catch(() => null); // tolerated, and ignored
  const user = await getUserFromRequest(request);

  let hash: string | null = null;
  if (!user) {
    hash = guestHash(cookies, true);
    // Fail closed: a database error used to count as "none used today".
    const used = await sessionsStartedThisWeek({ userId: null, guestHash: hash }, 'rating').catch(() => null);
    if (used === null) return json({ error: 'rating_unavailable' }, { status: 503 });
    // The IP check stops a guest dodging the limit by clearing cookies.
    if (used >= FREE_RATING_TESTS_PER_WEEK || !checkRateLimit(`rating-test:${getClientAddress()}:${weekKey()}`, FREE_RATING_TESTS_PER_WEEK, 7 * 86_400_000)) {
      // Refused either way, so the allowance reads as spent (a fresh cookie on
      // a connection that has used it would otherwise say "0 of 1 used").
      return json({
        error: 'quota_exceeded', endpoint: 'level_exam', tier: 'free', used: Math.max(used, FREE_RATING_TESTS_PER_WEEK), limit: FREE_RATING_TESTS_PER_WEEK,
        limit_kind: 'weekly', reset_at: periodResetAt('weekly'), upgrade_to: 'premium',
      }, { status: 429 });
    }
  }

  try {
    const owner = { userId: user?.id ?? null, guestHash: hash };
    // Check the allowance and the pool before spending the daily attempt.
    if (user) await enforceQuota({ userId: user.id, endpoint: 'level_exam', countOnly: true });
    const startRating = await serverStartRating(owner);
    const { exam, positions } = await startRatingTest(owner, startRating);
    if (user) await enforceQuota({ userId: user.id, endpoint: 'level_exam' });
    return json({ sessionId: exam.id, positions, startedAt: exam.started_at, startRating }, { headers: { 'cache-control': 'no-store' } });
  } catch (cause) {
    if (cause instanceof NotEnoughPositionsError) return json({ error: 'not_enough_positions' }, { status: 503 });
    if ((cause as { status?: number })?.status === 429) throw cause;
    console.error('[journey] rating test start failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'rating_unavailable' }, { status: 503 });
  }
};
