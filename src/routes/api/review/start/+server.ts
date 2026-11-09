import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { enforceQuota } from '$lib/server/quotas';

/**
 * Starting a full game review. The analysis itself runs in the browser, so this is the account's allowance, not the work:
 * a free account has one review a day, and a second that day is refused with the usual 429 that opens the Premium offer. A guest
 * has no account to count against, so the browser keeps their daily review (see the Review page); signed in or not, Premium
 * is unlimited.
 */
export const POST: RequestHandler = async ({ request }) => {
  const user = await getUserFromRequest(request);
  if (!user) return json({ ok: true, guest: true });
  const result = await enforceQuota({ userId: user.id, endpoint: 'game_review' });
  return json({ ok: true, tier: result.tier, used: result.used, limit: result.limit });
};
