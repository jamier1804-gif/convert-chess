import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { guestHash, subjectRatingsFor } from '$lib/server/levelExams';

// GET /api/journey/ratings — the player's level in every subject: the
// 30 day average of that subject's finished rating tests, or null if there
// is none yet. `ratable` says whether the subject has a test to take.
export const GET: RequestHandler = async ({ request, cookies }) => {
  const user = await getUserFromRequest(request);
  const owner = { userId: user?.id ?? null, guestHash: guestHash(cookies, false) };
  try {
    return json({ subjects: await subjectRatingsFor(owner) }, { headers: { 'cache-control': 'no-store' } });
  } catch (cause) {
    console.error('[journey] subject ratings failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'ratings_unavailable' }, { status: 503 });
  }
};
