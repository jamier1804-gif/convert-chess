import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { checkRateLimit } from '$lib/server/rateLimit';
import { guestHash, startSession } from '$lib/server/levelExams';
import { NotEnoughPositionsError } from '$lib/exam';
import { placementLevels, placementPlan } from '$lib/journey/placement';
import { recommendedStartLevel } from '$lib/journey/startLevel';

// POST /api/journey/placement { level } — deal an optional placement check
// around the suggested level. Free for everyone, guests included; it is
// graded like an exam but never counts as one and awards nothing.
const PLACEMENTS_PER_DAY = 5;

export const POST: RequestHandler = async ({ request, cookies, getClientAddress }) => {
  const body = await request.json().catch(() => null);
  const suggested = recommendedStartLevel(Number.isFinite(body?.level) ? Number(body.level) : null);
  const user = await getUserFromRequest(request);
  if (!checkRateLimit(`placement:${user?.id ?? getClientAddress()}`, PLACEMENTS_PER_DAY, 86_400_000)) {
    return json({ error: 'rate_limited' }, { status: 429 });
  }
  const owner = { userId: user?.id ?? null, guestHash: user ? null : guestHash(cookies, true) };
  const levels = placementLevels(suggested);
  try {
    const { exam, positions } = await startSession('placement', levels[0].id, placementPlan(levels), owner, 4);
    return json({ sessionId: exam.id, levels: levels.map((level) => level.id), positions }, { headers: { 'cache-control': 'no-store' } });
  } catch (cause) {
    if (cause instanceof NotEnoughPositionsError) return json({ error: 'not_enough_positions' }, { status: 503 });
    console.error('[journey] placement start failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'placement_unavailable' }, { status: 503 });
  }
};
