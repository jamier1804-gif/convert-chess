import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { ratingCommunityStats } from '$lib/server/ratingCommunity';

// GET /api/journey/community — how everyone's first rating test went: the
// average, and the spread a rating is placed against. Null when there are too
// few tests to give a number that means anything.
export const GET: RequestHandler = async () => {
  try {
    return json({ stats: await ratingCommunityStats() }, { headers: { 'cache-control': 'public, max-age=300, s-maxage=3600' } });
  } catch {
    return json({ error: 'community_unavailable' }, { status: 503 });
  }
};
