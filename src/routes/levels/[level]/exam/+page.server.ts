import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// The per-tier Final Challenges were replaced by one adaptive Endgame
// Rating Test. Old links (emails, bookmarks, scan reports) land on it.
export const load: PageServerLoad = () => {
  redirect(301, '/rating-test');
};
