// GET /api/reviews/reminders            → { enabled: boolean }
// PUT /api/reviews/reminders { enabled } → { enabled: boolean }
//
// The signed-in user's opt-in for "reviews due" email. Off unless they turn
// it on.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUser } from '$lib/server/auth';
import { getReviewReminders, setReviewReminders } from '$lib/server/reviewReminders';

export const GET: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  return json({ enabled: await getReviewReminders(user.id) });
};

export const PUT: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const body = await request.json().catch(() => null);
  if (typeof body?.enabled !== 'boolean') throw error(400, 'enabled (boolean) required');
  await setReviewReminders(user.id, body.enabled);
  return json({ enabled: body.enabled });
};
