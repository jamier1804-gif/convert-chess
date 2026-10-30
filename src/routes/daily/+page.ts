import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

// Daily puzzles were removed on 2026-10-30. Old links, emails and bookmarks
// still point here, so send them to the homepage instead of a 404.
export const load: PageLoad = () => {
  throw redirect(308, '/');
};
