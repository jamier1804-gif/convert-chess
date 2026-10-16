import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUser } from '$lib/server/auth';
import { reconcile, statsFor } from '$lib/server/journeyRewards';
import { acceptLocalDate } from '$lib/journey/rewards';

// GET /api/journey/stats?today=YYYY-MM-DD — total XP and training streak.
// Also pays any reward earned before XP existed (idempotent).
export const GET: RequestHandler = async ({ request, url }) => {
  const user = await requireUser(request);
  const today = acceptLocalDate(url.searchParams.get('today')) ?? new Date().toISOString().slice(0, 10);
  await reconcile(user.id).catch((cause) => console.warn('[journey] reconcile failed:', cause instanceof Error ? cause.message : cause));
  try {
    return json(await statsFor(user.id, today), { headers: { 'cache-control': 'no-store' } });
  } catch (cause) {
    console.error('[journey] stats failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'stats_unavailable' }, { status: 503 });
  }
};
