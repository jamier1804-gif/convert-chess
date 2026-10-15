import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { findCatalogLesson } from '$lib/server/lessonCatalog';
import {
  LUCENA_COURSE_ID,
  LUCENA_LESSON_SLUG,
  lucenaPracticeEnabled,
} from '$lib/server/lucenaPractice';

export const load: PageServerLoad = ({ params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!lucenaPracticeEnabled()) throw error(404, 'Not found');
  if (params.courseId !== LUCENA_COURSE_ID || params.lineId !== LUCENA_LESSON_SLUG) {
    throw redirect(307, `/courses/${encodeURIComponent(params.courseId)}/${encodeURIComponent(params.lineId)}/learn`);
  }
  const found = findCatalogLesson(params.courseId, params.lineId);
  if (!found) throw error(404, 'Lesson not found');
  return {
    courseId: params.courseId,
    lessonId: params.lineId,
    lessonName: found.lesson.title,
  };
};
