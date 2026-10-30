import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// The game scanner was removed on 2026-10-26. Old emails and bookmarks still
// point here, so send them to the homepage instead of a 404.
export const load: PageServerLoad = () => {
  throw redirect(308, '/');
};
