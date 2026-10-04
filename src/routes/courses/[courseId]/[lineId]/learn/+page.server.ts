import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import type { Course } from '$lib/courses/types';
import { courseLearnLines } from '$lib/courses/learnLines';
import { mergeCustomLevels } from '$lib/courses/customLevels';

export const load: PageServerLoad = async ({ fetch, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });

  const response = await fetch(`/courses/${encodeURIComponent(params.courseId)}.json`);
  if (!response.ok) throw error(404, 'Course not found');

  const course = await mergeCustomLevels((await response.json()) as Course, fetch);
  const lineStillExists = courseLearnLines(course).some((line) => line.id === params.lineId);
  if (!lineStillExists) {
    throw redirect(307, `/courses/${encodeURIComponent(params.courseId)}?content=latest`);
  }

  return { course };
};
