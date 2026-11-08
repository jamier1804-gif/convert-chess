import { redirect } from '@sveltejs/kit';
import { LEADERBOARD_ENABLED } from '$lib/features';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
  if (!LEADERBOARD_ENABLED) throw redirect(307, '/');
  return {};
};
