import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
  const response = await fetch(`/courses/${params.courseId}.json`);
  if (!response.ok) throw error(404, 'Course not found');
  return { course: await response.json() };
};
