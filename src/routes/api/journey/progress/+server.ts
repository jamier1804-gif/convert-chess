import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { guestHash, journeyEvidenceFor, progressFor } from '$lib/server/levelExams';

// GET /api/journey/progress — the server-owned half of the Endgame Journey:
// exam results per level and server-graded skill evidence. Lesson
// completion lives in the synced progress blob and is merged in the browser.
export const GET: RequestHandler = async ({ request, cookies }) => {
  const user = await getUserFromRequest(request);
  const owner = { userId: user?.id ?? null, guestHash: guestHash(cookies, false) };
  const [levels, graded] = await Promise.all([
    progressFor(owner).catch(() => null),
    journeyEvidenceFor(owner).catch(() => null),
  ]);
  return json(
    { levels: levels ?? [], evidence: graded?.evidence ?? [], tests: graded?.tests ?? [], signedIn: !!user, partial: levels === null || graded === null },
    { headers: { 'cache-control': 'no-store' } },
  );
};
