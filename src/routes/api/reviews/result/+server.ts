// POST /api/reviews/result { itemId, passed } → { item: ReviewItem, counted: boolean }
//
// Records one review. Only a review of an item that is actually due moves
// its box — replaying a position early is fine as practice, but must not
// let anyone skip intervals. The update is conditional on the due date it
// read, so two tabs submitting the same review can't both count.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUser } from '$lib/server/auth';
import { reviewsDb, REVIEW_COLUMNS, toReviewItem, type ReviewRow } from '$lib/server/reviews';
import { dueAtForBox, nextBox } from '$lib/reviews/schedule';

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const body = await request.json().catch(() => null);
  const itemId = body?.itemId;
  const passed = body?.passed;
  if (typeof itemId !== 'string' || itemId.length > 200) throw error(400, 'itemId required');
  if (typeof passed !== 'boolean') throw error(400, 'passed (boolean) required');

  const { data: row, error: readErr } = await reviewsDb
    .from('review_items')
    .select(REVIEW_COLUMNS)
    .eq('user_id', user.id)
    .eq('item_id', itemId)
    .maybeSingle();
  if (readErr) throw error(500, `review read: ${readErr.message}`);
  if (!row) throw error(404, 'review item not found');

  const current = row as ReviewRow;
  const now = new Date();
  if (new Date(current.due_at).getTime() > now.getTime()) {
    return json({ item: toReviewItem(current), counted: false });
  }

  const box = nextBox(current.box, passed);
  const { data: updated, error: upErr } = await reviewsDb
    .from('review_items')
    .update({
      box,
      due_at: dueAtForBox(box, now),
      reps: current.reps + 1,
      lapses: current.lapses + (passed ? 0 : 1),
      last_result: passed ? 'pass' : 'fail',
      last_reviewed_at: now.toISOString(),
    })
    .eq('user_id', user.id)
    .eq('item_id', itemId)
    .eq('due_at', current.due_at)
    .select(REVIEW_COLUMNS)
    .maybeSingle();
  if (upErr) throw error(500, `review write: ${upErr.message}`);
  if (!updated) {
    // Another request recorded this review first.
    return json({ item: toReviewItem(current), counted: false });
  }
  return json({ item: toReviewItem(updated as ReviewRow), counted: true });
};
