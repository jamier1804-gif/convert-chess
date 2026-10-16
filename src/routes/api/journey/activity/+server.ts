import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUser } from '$lib/server/auth';
import { checkRateLimit } from '$lib/server/rateLimit';
import { findCatalogLesson } from '$lib/server/lessonCatalog';
import { hasProtectedLessonChallenge } from '$lib/server/protectedLessonContent';
import { findExam } from '$lib/server/levelExams';
import { grant, rewardKeys, statsFor, type RewardEvent } from '$lib/server/journeyRewards';
import { acceptLocalDate, XP_REWARDS } from '$lib/journey/rewards';

// POST /api/journey/activity { kind, localDate, courseId?, lessonId?, sessionId? }
//
// Records real training: marks today as an active day and pays the reward
// it earns, at most once per reward key. The server decides what's earned:
// lessons must exist, and exam rewards come from the graded exam row.
//   lesson    — finished a lesson (first time: XP_REWARDS.lesson)
//   challenge — finished a lesson's practice drills (first time: XP_REWARDS.challenge)
//   session   — finished a graded exam / placement / workout (a first exam pass:
//               XP_REWARDS.examPass; the day's first workout: XP_REWARDS.workout)
//   practice  — finished a training-mode run (active day only)
export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  if (!checkRateLimit(`journey-activity:${user.id}`, 120, 60 * 60_000)) return json({ error: 'rate_limited' }, { status: 429 });
  const body = await request.json().catch(() => null);
  const localDate = acceptLocalDate(body?.localDate);
  if (!localDate) return json({ error: 'invalid_date' }, { status: 400 });

  const events: RewardEvent[] = [{ key: rewardKeys.day(localDate), kind: 'day', amount: 0, localDate }];
  const courseId = typeof body?.courseId === 'string' ? body.courseId : '';
  const lessonId = typeof body?.lessonId === 'string' ? body.lessonId : '';

  switch (body?.kind) {
    case 'lesson':
      if (!findCatalogLesson(courseId, lessonId)) return json({ error: 'unknown_lesson' }, { status: 400 });
      events.push({ key: rewardKeys.lesson(courseId, lessonId), kind: 'lesson', amount: XP_REWARDS.lesson, localDate });
      break;
    case 'challenge':
      if (!findCatalogLesson(courseId, lessonId) || !(await hasProtectedLessonChallenge(courseId, lessonId))) {
        return json({ error: 'unknown_lesson' }, { status: 400 });
      }
      events.push({ key: rewardKeys.challenge(courseId, lessonId), kind: 'challenge', amount: XP_REWARDS.challenge, localDate });
      break;
    case 'session': {
      const session = await findExam(typeof body?.sessionId === 'string' ? body.sessionId : '').catch(() => null);
      if (!session || session.user_id !== user.id || !session.finished_at) return json({ error: 'unknown_session' }, { status: 400 });
      if (session.kind === 'exam' && session.passed) {
        events.push({ key: rewardKeys.examPass(session.level), kind: 'exam_pass', amount: XP_REWARDS.examPass, localDate });
      }
      // One workout reward per day, however many workouts are played.
      if (session.kind === 'workout') {
        events.push({ key: rewardKeys.workout(localDate), kind: 'workout', amount: XP_REWARDS.workout, localDate });
      }
      // Practising one skill pays once per skill per day, so repeating it can't farm XP.
      const skillId = session.kind === 'skill' ? session.positions[0]?.skillId : null;
      if (skillId) events.push({ key: rewardKeys.skill(skillId, localDate), kind: 'skill', amount: XP_REWARDS.skill, localDate });
      break;
    }
    case 'practice':
      break;
    default:
      return json({ error: 'invalid_kind' }, { status: 400 });
  }

  try {
    const awarded = await grant(user.id, events);
    return json({ awarded, ...(await statsFor(user.id, localDate)) }, { headers: { 'cache-control': 'no-store' } });
  } catch (cause) {
    console.error('[journey] activity failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'activity_unavailable' }, { status: 503 });
  }
};
