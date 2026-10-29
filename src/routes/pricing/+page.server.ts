import type { PageServerLoad } from './$types';
import { ratingCommunityStats } from '$lib/server/ratingCommunity';

// Real numbers instead of testimonials: how many players have taken the test
// and what they averaged. Null until there are enough to be meaningful.
export const load: PageServerLoad = async ({ setHeaders }) => {
  setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=3600' });
  return { community: await ratingCommunityStats() };
};
