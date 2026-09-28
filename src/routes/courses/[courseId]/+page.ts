import { error } from '@sveltejs/kit';
import { loadReviewFlags } from '$lib/courses/reviewFlags';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
  const response = await fetch(`/courses/${params.courseId}.json`);
  if (!response.ok) throw error(404, 'Course not found');
  const reviewFlags = await loadReviewFlags(fetch);
  return { course: await response.json(), reviewFlags };
};
