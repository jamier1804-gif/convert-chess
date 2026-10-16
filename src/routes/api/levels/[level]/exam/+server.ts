import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { getUserFromRequest } from '$lib/server/auth';
import { enforceQuota, periodResetAt } from '$lib/server/quotas';
import { checkRateLimit } from '$lib/server/rateLimit';
import { guestHash, startExam } from '$lib/server/levelExams';
import { NotEnoughPositionsError } from '$lib/exam';
import { levelById } from '$lib/levels';
import { FREE_EXAMS_PER_DAY } from '$lib/limits';

// POST /api/levels/:level/exam — start an exam. Free accounts and guests
// get FREE_EXAMS_PER_DAY a day; Premium is unlimited.

const db = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function guestLimitReached(used: number) {
  return json({
    error: 'quota_exceeded', endpoint: 'level_exam', tier: 'free', used, limit: FREE_EXAMS_PER_DAY,
    limit_kind: 'daily', reset_at: periodResetAt('daily'), upgrade_to: 'premium',
  }, { status: 429 });
}

export const POST: RequestHandler = async ({ request, params, cookies, getClientAddress }) => {
  const level = levelById(Number(params.level));
  if (!level?.examLive) return json({ error: 'exam_not_available' }, { status: 404 });
  const user = await getUserFromRequest(request);

  let hash: string | null = null;
  if (!user) {
    hash = guestHash(cookies, true);
    const today = new Date().toISOString().slice(0, 10);
    const started = await db.from('level_exams').select('id', { count: 'exact', head: true })
      .eq('guest_token_hash', hash!).eq('kind', 'exam').gte('started_at', `${today}T00:00:00Z`);
    const used = started.count ?? 0;
    // The IP check stops a guest dodging the limit by clearing cookies.
    if (used >= FREE_EXAMS_PER_DAY || !checkRateLimit(`level-exam:${getClientAddress()}`, 3, 86_400_000)) {
      return guestLimitReached(used);
    }
  }

  try {
    // Check the pool before spending the daily attempt.
    const owner = { userId: user?.id ?? null, guestHash: hash };
    if (user) await enforceQuota({ userId: user.id, endpoint: 'level_exam', countOnly: true });
    const { exam, positions } = await startExam(level, owner);
    if (user) await enforceQuota({ userId: user.id, endpoint: 'level_exam' });
    return json({ examId: exam.id, level: level.id, positions }, { headers: { 'cache-control': 'no-store' } });
  } catch (cause) {
    if (cause instanceof NotEnoughPositionsError) return json({ error: 'not_enough_positions' }, { status: 503 });
    if ((cause as { status?: number })?.status === 429) throw cause;
    console.error('[levels] exam start failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'exam_unavailable' }, { status: 503 });
  }
};
