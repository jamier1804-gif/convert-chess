import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// The per-tier Final Challenges (and the rating test after them) are retired.
// Old links (emails, bookmarks, scan reports) land on the courses.
export const load: PageServerLoad = () => {
  redirect(301, '/');
};
