import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { authorizeLessonRequest, PRIVATE_LESSON_HEADERS, PUBLIC_LESSON_HEADERS } from '$lib/server/lessonEntitlements';
import { teachLesson } from '$lib/server/teachFiles';
import { isFreeSkill } from '$lib/courses/entitlements';
import { tacticsCourse } from '$lib/tactics/registry';

/**
 * The taught scenes of a Tactics, Openings or Strategy lesson. A free course is open to everyone; every other course is
 * Premium in full, so a guest or a free account gets a 403 and no lesson content. Who is asking is decided here from the
 * session, never from the browser's tier store.
 */
export const GET: RequestHandler = async ({ request, params, setHeaders }) => {
  const course = tacticsCourse(params.courseId);
  if (!course) throw error(404, 'Course not found');
  const lesson = teachLesson(params.courseId, params.lessonId);
  if (!lesson) throw error(404, 'Lesson not found');

  const free = isFreeSkill(course.id);
  setHeaders(free ? PUBLIC_LESSON_HEADERS : PRIVATE_LESSON_HEADERS);
  const access = await authorizeLessonRequest(request, free);
  if (!access.allowed) throw error(403, 'Premium required');
  return json({ lesson });
};
