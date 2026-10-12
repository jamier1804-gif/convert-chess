import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { findCatalogLesson } from '$lib/server/lessonCatalog';
import { authorizeLessonRequest, PRIVATE_LESSON_HEADERS } from '$lib/server/lessonEntitlements';
import { protectedLessonChallenge } from '$lib/server/protectedLessonContent';

export const GET: RequestHandler = async ({ request, params, setHeaders }) => {
  setHeaders(PRIVATE_LESSON_HEADERS);
  const catalogLesson = findCatalogLesson(params.courseId, params.lineId);
  if (!catalogLesson) throw error(404, 'Lesson not found');

  const access = await authorizeLessonRequest(request, catalogLesson.isFree);
  if (!access.allowed) throw error(403, 'Premium required');

  const challenge = protectedLessonChallenge(params.courseId, params.lineId);
  if (!challenge) throw error(404, 'Lesson challenge not found');

  return json({ challenge });
};
