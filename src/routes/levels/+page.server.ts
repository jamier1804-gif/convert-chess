import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// The old ladder page duplicated the Journey. Boss battles still live at
// /levels/[level]/exam; the overview itself is the Journey now.
export const load: PageServerLoad = () => {
  redirect(301, '/');
};
