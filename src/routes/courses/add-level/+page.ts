import { error } from '@sveltejs/kit';
import type { TracksFile } from '$lib/courses/types';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
  const response = await fetch('/lesson-catalog.json');
  if (!response.ok) throw error(404, 'Course list not found');
  return { tracks: (await response.json()) as TracksFile };
};
