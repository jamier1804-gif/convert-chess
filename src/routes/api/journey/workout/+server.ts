import { json, type Cookies } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { freeDailyLimitPayload, getEffectiveTier } from '$lib/server/quotas';
import { checkRateLimit } from '$lib/server/rateLimit';
import { guestHash, sessionsStartedToday, skillEvidenceFor, startSession, type ExamOwner } from '$lib/server/levelExams';
import { NotEnoughPositionsError } from '$lib/exam';
import { planWorkout } from '$lib/journey/workout';
import { acceptLocalDate } from '$lib/journey/rewards';
import { levelsWithContent, type LevelId } from '$lib/levels';
import { FREE_WORKOUTS_PER_DAY } from '$lib/limits';

// GET  /api/journey/workout?focus=1600&today=YYYY-MM-DD — today's plan (a preview).
// POST /api/journey/workout { focus, today } — deal it as a graded session.
// The plan is built here from the player's server-graded history, so the
// preview and the dealt workout are the same.

function focusFrom(value: unknown): LevelId {
  const levels = levelsWithContent();
  return levels.find((level) => level.id === Number(value))?.id ?? levels[0].id;
}

async function context(request: Request, cookies: Cookies, createGuest: boolean) {
  const user = await getUserFromRequest(request);
  const owner: ExamOwner = { userId: user?.id ?? null, guestHash: user ? null : guestHash(cookies, createGuest) };
  const premium = user ? (await getEffectiveTier(user.id)) === 'premium' : false;
  return { user, owner, premium };
}

export const GET: RequestHandler = async ({ request, cookies, url }) => {
  const { owner, premium } = await context(request, cookies, false);
  const today = acceptLocalDate(url.searchParams.get('today')) ?? new Date().toISOString().slice(0, 10);
  try {
    const [evidence, started] = await Promise.all([skillEvidenceFor(owner), sessionsStartedToday(owner, 'workout')]);
    const plan = planWorkout({ evidence, focusLevel: focusFrom(url.searchParams.get('focus')), today });
    return json({ plan, startedToday: started, remaining: premium ? null : Math.max(0, FREE_WORKOUTS_PER_DAY - started) },
      { headers: { 'cache-control': 'no-store' } });
  } catch (cause) {
    console.error('[journey] workout preview failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'workout_unavailable' }, { status: 503 });
  }
};

export const POST: RequestHandler = async ({ request, cookies, getClientAddress }) => {
  const body = await request.json().catch(() => null);
  const { user, owner, premium } = await context(request, cookies, true);
  if (!checkRateLimit(`workout:${user?.id ?? getClientAddress()}`, 20, 86_400_000)) return json({ error: 'rate_limited' }, { status: 429 });
  const today = acceptLocalDate(body?.today) ?? new Date().toISOString().slice(0, 10);
  try {
    const used = premium ? 0 : await sessionsStartedToday(owner, 'workout');
    if (!premium && used >= FREE_WORKOUTS_PER_DAY) {
      return json(freeDailyLimitPayload('workout', used, FREE_WORKOUTS_PER_DAY), { status: 429 });
    }
    const focus = focusFrom(body?.focus);
    const plan = planWorkout({ evidence: await skillEvidenceFor(owner), focusLevel: focus, today });
    const slots = plan.picks.map((pick) => ({ theme: pick.theme, skillId: pick.skillId, count: pick.count }));
    const { exam, positions } = await startSession('workout', focus, slots, owner, 6);
    return json({ sessionId: exam.id, plan, positions }, { headers: { 'cache-control': 'no-store' } });
  } catch (cause) {
    if (cause instanceof NotEnoughPositionsError) return json({ error: 'not_enough_positions' }, { status: 503 });
    console.error('[journey] workout start failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'workout_unavailable' }, { status: 503 });
  }
};
