// GET /api/reviews → { items: ReviewItem[] }
//
// Every review item for the signed-in user. The client works out today's
// queue and the "next review" date from these with $lib/reviews/schedule.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUser } from '$lib/server/auth';
import { reviewsDb, REVIEW_COLUMNS, toReviewItem, type ReviewRow } from '$lib/server/reviews';

export const GET: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const { data, error: readErr } = await reviewsDb
    .from('review_items')
    .select(REVIEW_COLUMNS)
    .eq('user_id', user.id)
    .order('due_at', { ascending: true })
    .limit(1000);
  if (readErr) throw error(500, `reviews read: ${readErr.message}`);
  return json({ items: ((data ?? []) as ReviewRow[]).map(toReviewItem) });
};
