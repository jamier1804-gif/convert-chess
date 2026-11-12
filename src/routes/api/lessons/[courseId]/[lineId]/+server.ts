import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { findCatalogLesson } from '$lib/server/lessonCatalog';
import {
  authorizeLessonRequest,
  authorizeRatingResultLesson,
  PRIVATE_LESSON_HEADERS,
  PUBLIC_LESSON_HEADERS,
} from '$lib/server/lessonEntitlements';
import { hasProtectedLessonChallenge, protectedLessonCourse } from '$lib/server/protectedLessonContent';

export const GET: RequestHandler = async ({ request, params, cookies, url, setHeaders }) => {
  const catalogLesson = findCatalogLesson(params.courseId, params.lineId);
  if (!catalogLesson) throw error(404, 'Lesson not found');
  const resultAccess = !catalogLesson.isFree && await authorizeRatingResultLesson(
    request, cookies, url.searchParams.get('result'), params.courseId, params.lineId,
  );
  setHeaders(catalogLesson.isFree ? PUBLIC_LESSON_HEADERS : PRIVATE_LESSON_HEADERS);

  const access = resultAccess
    ? { allowed: true as const }
    : await authorizeLessonRequest(request, catalogLesson.isFree, undefined, { lessonKey: `${params.courseId}:${params.lineId}`, spend: true });
  // A Premium lesson opens on a free account's daily allowance; past it (429), or for a guest (403), it does not.
  if (!access.allowed) {
    if (access.refusal === 'limit') return json({ error: 'daily_limit', used: access.used ?? null, limit: access.limit ?? null }, { status: 429 });
    throw error(403, access.refusal === 'signin' ? 'Sign in required' : 'Premium required');
  }

  const [course, hasChallenge] = await Promise.all([
    protectedLessonCourse(params.courseId, params.lineId),
    hasProtectedLessonChallenge(params.courseId, params.lineId),
  ]);
  if (!course) throw error(404, 'Lesson content not found');

  return json({
    course,
    hasChallenge,
    // A free account's daily lessons, when this one was just opened on them.
    ...('used' in access && access.used ? { allowance: { used: access.used, limit: access.limit } } : {}),
  });
};
