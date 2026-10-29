import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { checkRateLimit } from '$lib/server/rateLimit';
import { dailyCommunity, dailyHistory, dailyIsPersonal, dailyProgress, guestHash, ratingTestsFinishedTotal, startDailySession, type ExamOwner } from '$lib/server/levelExams';
import { NotEnoughPositionsError } from '$lib/exam';
import { dailyNumber, dailyStreak, utcDate } from '$lib/journey/daily';

// The Daily Endgame: one position a day, the same for everyone, free for
// everyone (guests too). GET is the summary the homepage card and the daily
// page show; POST deals today's position, or resumes the one already started.

async function ownerOf(request: Request, cookies: Parameters<typeof guestHash>[0], create: boolean) {
  const user = await getUserFromRequest(request);
  const owner: ExamOwner = { userId: user?.id ?? null, guestHash: user ? null : guestHash(cookies, create) };
  return { user, owner };
}

export const GET: RequestHandler = async ({ request, cookies, getClientAddress }) => {
  const { user, owner } = await ownerOf(request, cookies, false);
  if (!checkRateLimit(`daily-get:${user?.id ?? getClientAddress()}`, 120, 3_600_000)) return json({ error: 'rate_limited' }, { status: 429 });
  const date = utcDate();
  try {
    const [history, community, personal, tests] = await Promise.all([dailyHistory(owner), dailyCommunity(date), dailyIsPersonal(owner), ratingTestsFinishedTotal(owner)]);
    return json({
      number: dailyNumber(date),
      date,
      streak: dailyStreak(history.finishedDates, date),
      // today: not started (null), or how far through and how many solved.
      today: dailyProgress(history.today),
      // Personal dailies are different for every player, so the shared solve rate would mislead.
      // The daily is built from a rating test, so the pages hold it back until one is finished.
      hasTest: tests > 0,
      personal,
      community: personal ? null : community,
    }, { headers: { 'cache-control': 'no-store' } });
  } catch (cause) {
    console.error('[journey] daily summary failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'daily_unavailable' }, { status: 503 });
  }
};

export const POST: RequestHandler = async ({ request, cookies, getClientAddress }) => {
  const { user, owner } = await ownerOf(request, cookies, true);
  if (!checkRateLimit(`daily-start:${user?.id ?? getClientAddress()}`, 30, 86_400_000)) return json({ error: 'rate_limited' }, { status: 429 });
  const date = utcDate();
  try {
    const { exam, personal } = await startDailySession(owner, date);
    return json({ sessionId: exam.id, number: dailyNumber(date), finished: !!exam.finished_at, personal }, { headers: { 'cache-control': 'no-store' } });
  } catch (cause) {
    if (cause instanceof NotEnoughPositionsError) return json({ error: 'not_enough_positions' }, { status: 503 });
    console.error('[journey] daily start failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'daily_unavailable' }, { status: 503 });
  }
};
