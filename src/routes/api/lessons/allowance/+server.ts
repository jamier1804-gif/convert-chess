import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { getEffectiveTier, lessonAllowance } from '$lib/server/quotas';
import { FREE_PREMIUM_LESSONS_PER_DAY } from '$lib/limits';

/**
 * Today's Premium lessons for whoever is asking: unlimited for Premium, the daily count (and which lessons were opened)
 * for a free account, and the allowance a guest would get by signing up.
 */
export const GET: RequestHandler = async ({ request }) => {
  const user = await getUserFromRequest(request);
  const headers = { 'cache-control': 'private, no-store' };
  if (!user) return json({ tier: 'guest', used: 0, limit: FREE_PREMIUM_LESSONS_PER_DAY, opened: [] }, { headers });
  const tier = await getEffectiveTier(user.id);
  if (tier === 'premium') return json({ tier, used: 0, limit: null, opened: [] }, { headers });
  return json({ tier, ...(await lessonAllowance(user.id)) }, { headers });
};
