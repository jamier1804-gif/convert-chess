import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { authorizeLessonRequest, PRIVATE_LESSON_HEADERS, PUBLIC_LESSON_HEADERS } from '$lib/server/lessonEntitlements';
import { teachLesson } from '$lib/server/teachFiles';
import { isFreeSkill } from '$lib/courses/entitlements';
import { tacticsCourse } from '$lib/tactics/registry';

/**
 * The taught scenes of a Tactics, Openings or Strategy lesson, and the door to the whole lesson. A free course is open to
 * everyone. A Premium course's lesson opens for Premium, and for a free account on its daily allowance (one of today's
 * lessons is spent here); a guest gets a 403 (sign in for the daily lessons) and a free account past today's a 429. A
 * lesson with no taught part answers `lesson: null` once allowed. Who is asking is decided here from the session, never
 * from the browser's tier store.
 */
export const GET: RequestHandler = async ({ request, params, setHeaders }) => {
  const course = tacticsCourse(params.courseId);
  if (!course) throw error(404, 'Course not found');
  const entry = course.lessons.find((l) => l.id === params.lessonId);
  if (!entry) throw error(404, 'Lesson not found');

  const free = isFreeSkill(course.id);
  setHeaders(free ? PUBLIC_LESSON_HEADERS : PRIVATE_LESSON_HEADERS);
  const access = await authorizeLessonRequest(request, free, undefined, { lessonKey: `${course.id}:${params.lessonId}`, spend: true });
  if (!access.allowed) {
    if (access.refusal === 'limit') return json({ error: 'daily_limit', used: access.used ?? null, limit: access.limit ?? null }, { status: 429 });
    throw error(403, access.refusal === 'signin' ? 'Sign in required' : 'Premium required');
  }
  return json({ lesson: teachLesson(params.courseId, params.lessonId) ?? null, ...(access.used ? { allowance: { used: access.used, limit: access.limit } } : {}) });
};
