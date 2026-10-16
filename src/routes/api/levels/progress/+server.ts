import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { guestHash, progressFor } from '$lib/server/levelExams';

// GET /api/levels/progress — the player's best result per level.
export const GET: RequestHandler = async ({ request, cookies }) => {
  const user = await getUserFromRequest(request);
  const progress = await progressFor({ userId: user?.id ?? null, guestHash: guestHash(cookies, false) }).catch(() => []);
  return json({ progress, signedIn: !!user }, { headers: { 'cache-control': 'no-store' } });
};
