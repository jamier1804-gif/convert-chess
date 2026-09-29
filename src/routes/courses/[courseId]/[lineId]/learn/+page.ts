import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';
import type { Course } from '$lib/courses/types';

export const load: PageLoad = async ({ fetch, params }) => {
  const response = await fetch(`/courses/${params.courseId}.json`);
  if (!response.ok) return {};

  const course = (await response.json()) as Course;
  const lineStillExists = course.lines.some((line) => line.id === params.lineId);
  if (!lineStillExists) {
    throw redirect(307, `/courses/${encodeURIComponent(params.courseId)}?content=latest`);
  }

  return {};
};
