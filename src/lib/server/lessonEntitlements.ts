import type { Cookies } from '@sveltejs/kit';
import { getUserFromRequest, type AuthedUser } from '$lib/server/auth';
import { getEffectiveTier, lessonOpenedToday, spendLessonAllowance, type Tier } from '$lib/server/quotas';
import { skillForLesson } from '$lib/levels';
import { findExam, guestHash, ownsExam, type ExamRow } from '$lib/server/levelExams';

export interface LessonAccessActor {
  userId: string | null;
  tier: Tier;
}

export interface LessonAccessDependencies {
  getUser(request: Request): Promise<AuthedUser | null>;
  getTier(userId: string | null): Promise<Tier>;
  /** The daily Premium lessons of a free account (quotas.ts); tests that leave them out get the old all-or-nothing rule. */
  openedToday?(userId: string, lessonKey: string): Promise<boolean>;
  spendLesson?(userId: string, lessonKey: string): Promise<{ allowed: boolean; used: number; limit: number }>;
}

const productionDependencies: LessonAccessDependencies = {
  getUser: getUserFromRequest,
  getTier: getEffectiveTier,
  openedToday: lessonOpenedToday,
  spendLesson: spendLessonAllowance,
};

/** Why a lesson was refused: a guest has to sign in for the daily lessons, a free account has used today's. */
export type LessonRefusal = 'signin' | 'limit' | 'premium';

export interface LessonAccessOptions {
  /** `courseId:lessonId`: lets a free account open the lesson on its daily allowance. */
  lessonKey?: string;
  /** Spend one of today's lessons if this one is not open yet (the lesson itself); its extras only check. */
  spend?: boolean;
}

export function mayReadLesson(isFree: boolean, actor: LessonAccessActor): boolean {
  return isFree || actor.tier === 'premium';
}

/**
 * Resolve identity and subscription status on the server. A browser's tier
 * store is never consulted and a caller-supplied user id is never trusted.
 */
export async function authorizeLessonRequest(
  request: Request,
  isFree: boolean,
  dependencies: LessonAccessDependencies = productionDependencies,
  options: LessonAccessOptions = {},
): Promise<{ allowed: boolean; actor: LessonAccessActor; refusal?: LessonRefusal; used?: number; limit?: number }> {
  // Public lessons are deliberately available to guests. There is no reason
  // to spend an auth lookup on them, and their protected payload is limited to
  // that one lesson by protectedLessonCourse().
  if (isFree) return { allowed: true, actor: { userId: null, tier: 'free' } };

  const user = await dependencies.getUser(request);
  if (!user) return { allowed: false, actor: { userId: null, tier: 'free' }, refusal: options.lessonKey ? 'signin' : 'premium' };

  const tier = await dependencies.getTier(user.id);
  const actor = { userId: user.id, tier };
  if (mayReadLesson(false, actor)) return { allowed: true, actor };

  // A free account: the lesson opens on today's allowance, or already did today.
  const key = options.lessonKey;
  if (!key || !dependencies.openedToday || !dependencies.spendLesson) return { allowed: false, actor, refusal: 'premium' };
  if (await dependencies.openedToday(user.id, key)) return { allowed: true, actor };
  if (!options.spend) return { allowed: false, actor, refusal: 'limit' };
  const spent = await dependencies.spendLesson(user.id, key);
  return spent.allowed
    ? { allowed: true, actor, used: spent.used, limit: spent.limit }
    : { allowed: false, actor, refusal: 'limit', used: spent.used, limit: spent.limit };
}

/**
 * A completed rating test unlocks one personalized sample: the first lesson
 * for a technique that test actually found the player missed. This keeps the
 * diagnosis and treatment honest without exposing the rest of Premium.
 */
export function ratingExamUnlocksLesson(exam: ExamRow, courseId: string, lineId: string): boolean {
  if (exam.kind !== 'rating' || !exam.finished_at) return false;
  const found = skillForLesson(courseId, lineId);
  const firstLesson = found?.skill.lessons[0];
  if (!found || !firstLesson || firstLesson.courseId !== courseId || firstLesson.lessonId !== lineId) return false;
  return exam.positions.some((position, index) =>
    position.skillId === found.skill.id && exam.results[String(index)]?.passed === false,
  );
}

/** Server-verified access for the one personalized lesson linked from a result card. */
export async function authorizeRatingResultLesson(
  request: Request,
  cookies: Cookies,
  resultExamId: string | null,
  courseId: string,
  lineId: string,
): Promise<boolean> {
  if (!resultExamId) return false;
  const exam = await findExam(resultExamId).catch(() => null);
  if (!exam) return false;
  const user = exam.user_id ? await getUserFromRequest(request) : null;
  const owner = { userId: user?.id ?? null, guestHash: exam.user_id ? null : guestHash(cookies, false) };
  return ownsExam(exam, owner) && ratingExamUnlocksLesson(exam, courseId, lineId);
}

export const PRIVATE_LESSON_HEADERS = {
  'cache-control': 'private, no-store, max-age=0',
  'vary': 'Authorization',
} as const;

// Free lesson payloads are intentionally public. Let the browser and edge
// cache them so repeat visitors do not pay another Render + database round
// trip. Premium payloads must continue using PRIVATE_LESSON_HEADERS.
export const PUBLIC_LESSON_HEADERS = {
  // Keep the shared TTL short: if catalogue ordering ever changes which
  // lessons are free, an old public response must age out promptly.
  'cache-control': 'public, max-age=60, s-maxage=300, must-revalidate',
} as const;
