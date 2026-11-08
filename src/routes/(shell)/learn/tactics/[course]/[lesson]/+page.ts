import { error } from '@sveltejs/kit';
import { tacticsLesson } from '$lib/tactics/catalog';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
  const found = tacticsLesson(params.course, params.lesson);
  if (!found) error(404, 'Lesson not found');
  return found;
};
