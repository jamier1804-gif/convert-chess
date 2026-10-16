import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUser } from '$lib/server/auth';
import { claimGuestExams, guestHash } from '$lib/server/levelExams';

// POST /api/levels/claim — after sign-up/sign-in, move exams taken as a
// guest on this browser onto the account so the level is kept.
export const POST: RequestHandler = async ({ request, cookies }) => {
  const user = await requireUser(request);
  const hash = guestHash(cookies, false);
  if (!hash) return json({ claimed: 0 });
  const claimed = await claimGuestExams(user.id, hash).catch(() => 0);
  if (claimed) cookies.delete('cc_exam_guest', { path: '/' });
  return json({ claimed });
};
