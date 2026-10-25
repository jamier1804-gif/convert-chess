import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { checkRateLimit } from '$lib/server/rateLimit';
import { findExam, guestHash, ownsExam, startRatingCorrection } from '$lib/server/levelExams';

// POST /api/levels/exam/:examId/correction { index }
// Starts a fresh, one-position session containing an exact miss from a
// completed rating test. Ownership is inherited from the source test.
export const POST: RequestHandler = async ({ request, params, cookies, getClientAddress }) => {
  if (!checkRateLimit(`rating-correction:${getClientAddress()}`, 20, 10 * 60_000)) {
    return json({ error: 'rate_limited' }, { status: 429 });
  }
  const body = await request.json().catch(() => null);
  const index = body?.index;
  if (!Number.isInteger(index) || index < 0 || index > 20) return json({ error: 'invalid_request' }, { status: 400 });

  const source = await findExam(params.examId).catch(() => null);
  const user = source?.user_id ? await getUserFromRequest(request) : null;
  const owner = { userId: user?.id ?? null, guestHash: source && !source.user_id ? guestHash(cookies, false) : null };
  if (!source || !ownsExam(source, owner)) return json({ error: 'not_found' }, { status: 404 });

  try {
    const { exam, positions } = await startRatingCorrection(source, index);
    return json({ sessionId: exam.id, positions }, { headers: { 'cache-control': 'no-store' } });
  } catch (cause) {
    if (cause instanceof Error && cause.message === 'invalid_correction') {
      return json({ error: 'invalid_correction' }, { status: 409 });
    }
    console.warn('[rating-correction] start failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'correction_unavailable' }, { status: 503 });
  }
};
