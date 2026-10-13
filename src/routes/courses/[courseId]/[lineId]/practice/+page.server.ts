import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { findCatalogLesson } from '$lib/server/lessonCatalog';
import { hasProtectedLessonChallenge } from '$lib/server/protectedLessonContent';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });

  const found = findCatalogLesson(params.courseId, params.lineId);
  if (!found) throw redirect(307, '/#courses');

  // Only lessons with a challenge have a practice page; any other link
  // goes back to the lesson itself.
  if (!(await hasProtectedLessonChallenge(params.courseId, params.lineId))) {
    throw redirect(307, `/courses/${encodeURIComponent(params.courseId)}/${encodeURIComponent(params.lineId)}/learn`);
  }

  return {
    courseId: found.course.id,
    trackId: found.track.id,
    lessonId: params.lineId,
    lessonName: found.lesson.title,
    nextLessonHref: found.nextLesson ? `/courses/${found.course.id}/${found.nextLesson.id}/learn` : null,
  };
};
