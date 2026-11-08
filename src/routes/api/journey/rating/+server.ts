import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { dayKey, getEffectiveTier, periodResetAt } from '$lib/server/quotas';
import { checkRateLimit } from '$lib/server/rateLimit';
import { guestHash, ratingTestsFinishedToday, ratingTestsFinishedTotal, startRatingTest } from '$lib/server/levelExams';
import { NotEnoughPositionsError } from '$lib/exam';
import { serverStartRating } from '$lib/server/ratingStart';
import { DEFAULT_RATED_SUBJECT, isRatedSubject, isSubjectId } from '$lib/redesign/subjects';
import { FREE_INTRO_RATING_TESTS, FREE_RATING_TESTS_PER_DAY, GUEST_INTRO_RATING_TESTS } from '$lib/limits';

/** Starts a guest may make on one connection a day: room to quit and restart, not to farm tests by clearing cookies. */
const GUEST_STARTS_PER_IP_PER_DAY = 5;

// POST /api/journey/rating — start an adaptive rating test for a subject
// (body `{ subject }`, endgames when omitted), beginning near the player's current estimate, which the server works out
// from what it has stored (serverStartRating). Any `startRating` in the body
// (older clients sent one) is ignored: trusting it let a forged value pick
// the tier the test starts at. Free accounts and guests get one completed
// test a day (see limits.ts): a test they quit doesn't count, so they can
// start again. A guest gets the first test; an account unlocks the second
// introductory test immediately. After two completed tests the usual daily
// allowance applies. Premium is unlimited.
export const POST: RequestHandler = async ({ request, cookies, getClientAddress }) => {
  const body = await request.json().catch(() => null) as { subject?: unknown } | null;
  // Only `subject` is read from the body. A named subject must exist and have
  // a test: checked before anything is counted or started.
  const named = body?.subject;
  if (named !== undefined && !isSubjectId(named)) return json({ error: 'unknown_subject' }, { status: 400 });
  const subject = named ?? DEFAULT_RATED_SUBJECT;
  if (!isRatedSubject(subject)) return json({ error: 'subject_not_rated', subject }, { status: 422 });
  const user = await getUserFromRequest(request);
  const hash = user ? null : guestHash(cookies, true);
  const owner = { userId: user?.id ?? null, guestHash: hash };

  const tier = user ? await getEffectiveTier(user.id) : 'free';
  if (tier !== 'premium') {
    // Fail closed: a database error used to count as "none used today".
    const counts = await Promise.all([
      ratingTestsFinishedToday(owner),
      ratingTestsFinishedTotal(owner),
    ]).catch(() => null);
    if (!counts) return json({ error: 'rating_unavailable' }, { status: 503 });
    const [usedToday, usedTotal] = counts;

    // The second introductory test is an account benefit, not another guest
    // cookie allowance. This makes creating an account useful at the exact
    // moment someone wants to measure their improvement.
    if (!user && usedTotal >= GUEST_INTRO_RATING_TESTS) {
      return json({
        error: 'account_required', benefit: 'second_rating_test', used: usedTotal,
        limit: GUEST_INTRO_RATING_TESTS,
      }, { status: 403 });
    }

    // The IP check stops a guest dodging the limit by clearing cookies.
    const ipAllowed = user || checkRateLimit(`rating-test:${getClientAddress()}:${dayKey()}`, GUEST_STARTS_PER_IP_PER_DAY, 86_400_000);
    const hasIntroTest = !!user && usedTotal < FREE_INTRO_RATING_TESTS;
    if ((!hasIntroTest && usedToday >= FREE_RATING_TESTS_PER_DAY) || !ipAllowed) {
      // Refused either way, so the allowance reads as spent (a fresh cookie on
      // a connection that has used it would otherwise say "0 of 1 used").
      return json({
        error: 'quota_exceeded', endpoint: 'level_exam', tier: 'free', used: Math.max(usedToday, FREE_RATING_TESTS_PER_DAY), limit: FREE_RATING_TESTS_PER_DAY,
        limit_kind: 'daily', reset_at: periodResetAt('daily'), upgrade_to: 'premium',
      }, { status: 429 });
    }
  }

  try {
    const startRating = await serverStartRating(owner);
    const { exam, positions } = await startRatingTest(owner, startRating, subject);
    return json({ sessionId: exam.id, positions, startedAt: exam.started_at, startRating }, { headers: { 'cache-control': 'no-store' } });
  } catch (cause) {
    if (cause instanceof NotEnoughPositionsError) return json({ error: 'not_enough_positions' }, { status: 503 });
    console.error('[journey] rating test start failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'rating_unavailable' }, { status: 503 });
  }
};
