import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { findCatalogLesson } from '$lib/server/lessonCatalog';
import { levelsEnabled } from '$lib/server/flags';
import { themeForLesson } from '$lib/practice/themes';

export const load: PageServerLoad = ({ params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!levelsEnabled()) throw error(404, 'Not found');
  const theme = themeForLesson(params.courseId, params.lineId);
  if (!theme) {
    throw redirect(307, `/courses/${encodeURIComponent(params.courseId)}/${encodeURIComponent(params.lineId)}/learn`);
  }
  const found = findCatalogLesson(params.courseId, params.lineId);
  if (!found) throw error(404, 'Lesson not found');
  return {
    courseId: params.courseId,
    lessonId: params.lineId,
    lessonName: found.lesson.title,
    theme: { id: theme.id, name: theme.name, goal: theme.goal, brief: theme.brief },
  };
};
