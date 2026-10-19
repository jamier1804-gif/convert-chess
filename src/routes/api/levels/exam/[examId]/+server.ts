import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { examPositionViews, guestHash, loadExam, resultsArray, sessionSize } from '$lib/server/levelExams';

// GET /api/levels/exam/:examId — the exam's positions and results so far,
// so a reload can pick up where the player left off.
export const GET: RequestHandler = async ({ request, params, cookies }) => {
  const user = await getUserFromRequest(request);
  const exam = await loadExam(params.examId, { userId: user?.id ?? null, guestHash: guestHash(cookies, false) }).catch(() => null);
  if (!exam) return json({ error: 'not_found' }, { status: 404 });
  return json({
    examId: exam.id,
    level: exam.level,
    positions: await examPositionViews(exam),
    results: resultsArray(exam),
    finished: !!exam.finished_at,
    total: sessionSize(exam),
    rating: exam.kind === 'rating' && exam.finished_at ? exam.score : null,
  }, { headers: { 'cache-control': 'no-store' } });
};
