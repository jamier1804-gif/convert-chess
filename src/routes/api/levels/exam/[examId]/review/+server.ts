import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { checkRateLimit } from '$lib/server/rateLimit';
import { examPositionViews, findExam, guestHash, lineOf, ownsExam } from '$lib/server/levelExams';
import { lookupMateInfo, lookupPracticeTablebase } from '$lib/server/practiceTablebase';
import { buildReview, ReviewError } from '$lib/practice/review';
import { MOVE_CAP } from '$lib/practice/finish';

// POST /api/levels/exam/:examId/review  { index, moves }
// The review of one position after it's been graded: tablebase verdicts for
// the eval bar, a badge for each of the learner's moves, and best play from
// where it ended ("Watch it play out"). Only for graded positions, so the
// tablebase still never helps while a position is being played.
export const POST: RequestHandler = async ({ request, params, cookies, getClientAddress }) => {
  if (!checkRateLimit(`level-exam-review:${getClientAddress()}`, 120, 10 * 60_000)) {
    return json({ error: 'rate_limited' }, { status: 429 });
  }
  const body = await request.json().catch(() => null);
  const index = body?.index;
  const moves: unknown = body?.moves ?? [];
  if (!Number.isInteger(index) || !Array.isArray(moves) || moves.length > MOVE_CAP * 2 + 2 || !moves.every((move) => typeof move === 'string')) {
    return json({ error: 'invalid_request' }, { status: 400 });
  }

  const exam = await findExam(params.examId).catch(() => null);
  const user = exam?.user_id ? await getUserFromRequest(request) : null;
  const owner = { userId: user?.id ?? null, guestHash: exam && !exam.user_id ? guestHash(cookies, false) : null };
  if (!exam || !ownsExam(exam, owner)) return json({ error: 'not_found' }, { status: 404 });
  const result = exam.results[String(index)];
  if (!result) return json({ error: 'not_graded' }, { status: 409 });
  const view = (await examPositionViews(exam)).find((position) => position.index === index);
  if (!view) return json({ error: 'not_found' }, { status: 404 });

  try {
    const review = await buildReview({
      fen: view.fen,
      sideToPlay: view.sideToPlay,
      // The line the server accepted; older sessions didn't store one.
      moves: lineOf(exam, index).length ? lineOf(exam, index) : moves as string[],
      lookup: lookupPracticeTablebase,
      mateInfo: lookupMateInfo,
      // A solved position needs no "what happens next".
      continuationPlies: result.passed ? 0 : undefined,
    });
    return json(review, { headers: { 'cache-control': 'no-store' } });
  } catch (cause) {
    if (cause instanceof ReviewError) return json({ error: 'invalid_moves' }, { status: 400 });
    console.warn('[levels] review failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'review_unavailable' }, { status: 503 });
  }
};
