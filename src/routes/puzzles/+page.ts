import { redirect } from '@sveltejs/kit';
import { courseFromSearch } from '$lib/arcade/courseGames';
import type { PageLoad } from './$types';

// Puzzles is a course mode: it only has something to play when opened from a course. Anywhere else the address would
// land on "No puzzles for this course yet", so send it to Practice, where the standalone modes live.
export const load: PageLoad = ({ url }) => {
  if (!courseFromSearch(url.searchParams)) redirect(307, '/practice');
};
