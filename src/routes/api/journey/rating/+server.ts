import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { dayKey, getEffectiveTier, periodResetAt } from '$lib/server/quotas';
import { checkRateLimit } from '$lib/server/rateLimit';
import { guestHash, ratingTestsFinishedToday, startRatingTest } from '$lib/server/levelExams';
import { NotEnoughPositionsError } from '$lib/exam';
import { serverStartRating } from '$lib/server/ratingStart';
import { FREE_RATING_TESTS_PER_DAY } from '$lib/limits';

/** Starts a guest may make on one connection a day: room to quit and restart, not to farm tests by clearing cookies. */
const GUEST_STARTS_PER_IP_PER_DAY = 5;

// POST /api/journey/rating — start an adaptive Endgame Rating Test,
// beginning near the player's current estimate, which the server works out
// from what it has stored (serverStartRating). Any `startRating` in the body
// (older clients sent one) is ignored: trusting it let a forged value pick
// the tier the test starts at. Free accounts and guests get one completed
// test a day (see limits.ts): a test they quit doesn't count, so they can
// start again. Premium is unlimited.
export const POST: RequestHandler = async ({ request, cookies, getClientAddress }) => {
  await request.json().catch(() => null); // tolerated, and ignored
  const user = await getUserFromRequest(request);
  const hash = user ? null : guestHash(cookies, true);
  const owner = { userId: user?.id ?? null, guestHash: hash };

  const tier = user ? await getEffectiveTier(user.id) : 'free';
  if (tier !== 'premium') {
    // Fail closed: a database error used to count as "none used today".
    const used = await ratingTestsFinishedToday(owner).catch(() => null);
    if (used === null) return json({ error: 'rating_unavailable' }, { status: 503 });
    // The IP check stops a guest dodging the limit by clearing cookies.
    const ipAllowed = user || checkRateLimit(`rating-test:${getClientAddress()}:${dayKey()}`, GUEST_STARTS_PER_IP_PER_DAY, 86_400_000);
    if (used >= FREE_RATING_TESTS_PER_DAY || !ipAllowed) {
      // Refused either way, so the allowance reads as spent (a fresh cookie on
      // a connection that has used it would otherwise say "0 of 1 used").
      return json({
        error: 'quota_exceeded', endpoint: 'level_exam', tier: 'free', used: Math.max(used, FREE_RATING_TESTS_PER_DAY), limit: FREE_RATING_TESTS_PER_DAY,
        limit_kind: 'daily', reset_at: periodResetAt('daily'), upgrade_to: 'premium',
      }, { status: 429 });
    }
  }

  try {
    const startRating = await serverStartRating(owner);
    const { exam, positions } = await startRatingTest(owner, startRating);
    return json({ sessionId: exam.id, positions, startedAt: exam.started_at, startRating }, { headers: { 'cache-control': 'no-store' } });
  } catch (cause) {
    if (cause instanceof NotEnoughPositionsError) return json({ error: 'not_enough_positions' }, { status: 503 });
    console.error('[journey] rating test start failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'rating_unavailable' }, { status: 503 });
  }
};
