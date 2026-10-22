import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { freeDailyLimitPayload, getEffectiveTier } from '$lib/server/quotas';
import { checkRateLimit } from '$lib/server/rateLimit';
import { guestHash, sessionsStartedToday, startSession } from '$lib/server/levelExams';
import { NotEnoughPositionsError } from '$lib/exam';
import { skillById } from '$lib/levels';
import { FREE_SKILL_SESSIONS_PER_DAY, SKILL_SESSION_SIZE } from '$lib/limits';

// POST /api/journey/skill { skillId } — deal a short graded session of one
// skill's validated positions ("Prove it"). Graded like an exam, so solved
// positions count towards mastering the skill; it never awards a level.
export const POST: RequestHandler = async ({ request, cookies, getClientAddress }) => {
  const body = await request.json().catch(() => null);
  const found = typeof body?.skillId === 'string' ? skillById(body.skillId) : null;
  if (!found?.skill.examTheme) return json({ error: 'skill_not_practisable' }, { status: 404 });

  const user = await getUserFromRequest(request);
  if (!checkRateLimit(`skill-session:${user?.id ?? getClientAddress()}`, 40, 86_400_000)) return json({ error: 'rate_limited' }, { status: 429 });
  const owner = { userId: user?.id ?? null, guestHash: user ? null : guestHash(cookies, true) };
  const premium = user ? (await getEffectiveTier(user.id)) === 'premium' : false;
  try {
    const used = premium ? 0 : await sessionsStartedToday(owner, 'skill');
    if (!premium && used >= FREE_SKILL_SESSIONS_PER_DAY) {
      return json(freeDailyLimitPayload('mastery_test', used, FREE_SKILL_SESSIONS_PER_DAY), { status: 429 });
    }
    const slot = { theme: found.skill.examTheme, skillId: found.skill.id, count: SKILL_SESSION_SIZE };
    const { exam, positions } = await startSession('skill', found.level.id, [slot], owner, 6);
    return json({ sessionId: exam.id, positions }, { headers: { 'cache-control': 'no-store' } });
  } catch (cause) {
    if (cause instanceof NotEnoughPositionsError) return json({ error: 'not_enough_positions' }, { status: 503 });
    console.error('[journey] skill session failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'skill_session_unavailable' }, { status: 503 });
  }
};
