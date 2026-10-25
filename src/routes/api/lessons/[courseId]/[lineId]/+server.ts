import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { findCatalogLesson } from '$lib/server/lessonCatalog';
import {
  authorizeLessonRequest,
  authorizeRatingResultLesson,
  PRIVATE_LESSON_HEADERS,
  PUBLIC_LESSON_HEADERS,
} from '$lib/server/lessonEntitlements';
import { hasProtectedLessonChallenge, previewLessonCourse, protectedLessonCourse } from '$lib/server/protectedLessonContent';

export const GET: RequestHandler = async ({ request, params, cookies, url, setHeaders }) => {
  const catalogLesson = findCatalogLesson(params.courseId, params.lineId);
  if (!catalogLesson) throw error(404, 'Lesson not found');
  const resultAccess = !catalogLesson.isFree && await authorizeRatingResultLesson(
    request, cookies, url.searchParams.get('result'), params.courseId, params.lineId,
  );
  setHeaders(catalogLesson.isFree ? PUBLIC_LESSON_HEADERS : PRIVATE_LESSON_HEADERS);

  const access = resultAccess ? { allowed: true } : await authorizeLessonRequest(request, catalogLesson.isFree);
  if (!access.allowed) {
    // Free players try the first example of a multi-example Premium lesson;
    // the paywall comes after it, once they've seen what the lesson is.
    const preview = await previewLessonCourse(params.courseId, params.lineId);
    if (!preview) throw error(403, 'Premium required');
    return json({ course: preview.course, hasChallenge: false, preview: { totalExamples: preview.totalExamples } });
  }

  const [course, hasChallenge] = await Promise.all([
    protectedLessonCourse(params.courseId, params.lineId),
    hasProtectedLessonChallenge(params.courseId, params.lineId),
  ]);
  if (!course) throw error(404, 'Lesson content not found');

  return json({
    course,
    hasChallenge,
  });
};
