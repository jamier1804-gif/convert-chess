import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { guestHash, playerRatingFor } from '$lib/server/levelExams';

// GET /api/journey/level — the player's one level: the 30 day average of
// their finished rating tests, or null if there is none yet, with the history
// behind it.
export const GET: RequestHandler = async ({ request, cookies }) => {
  const user = await getUserFromRequest(request);
  const owner = { userId: user?.id ?? null, guestHash: guestHash(cookies, false) };
  try {
    return json({ level: await playerRatingFor(owner) }, { headers: { 'cache-control': 'no-store' } });
  } catch (cause) {
    console.error('[journey] level failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'level_unavailable' }, { status: 503 });
  }
};
