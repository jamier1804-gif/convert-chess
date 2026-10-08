// POST /api/reviews/enroll { lessons: [{ courseId, lessonId, completedAt? }] }
//   → { enrolled: number }
//
// Puts finished guided lessons on the review schedule. Idempotent: lessons
// already enrolled keep their existing box and due date, so the client can
// send its whole completed-lesson list on every visit (that's also how
// lessons finished before reviews existed, or while signed out, get picked
// up). The first review falls one box-0 interval after the lesson was
// finished, so an old lesson is due straight away.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUser } from '$lib/server/auth';
import { reviewsDb, courseLessonIds } from '$lib/server/reviews';
import { courseReviewItemId, dueAtForBox, isValidIdPart } from '$lib/reviews/schedule';

const MAX_LESSONS = 200;

export const POST: RequestHandler = async ({ request, fetch }) => {
  const user = await requireUser(request);
  const body = await request.json().catch(() => null);
  const lessons = body?.lessons;
  if (!Array.isArray(lessons)) throw error(400, 'lessons (array) required');
  if (lessons.length > MAX_LESSONS) throw error(413, 'too many lessons');

  const now = new Date();
  const rows: Record<string, unknown>[] = [];
  const seen = new Set<string>();
  for (const entry of lessons) {
    const courseId = entry?.courseId;
    const lessonId = entry?.lessonId;
    if (!isValidIdPart(courseId) || !isValidIdPart(lessonId)) continue;
    const itemId = courseReviewItemId(courseId, lessonId);
    if (seen.has(itemId)) continue;
    // Only real guided lessons of a shipped course — the client can't
    // invent review items.
    const lessonIds = await courseLessonIds(fetch, courseId);
    if (!lessonIds?.has(lessonId)) continue;
    seen.add(itemId);

    const completed = new Date(typeof entry?.completedAt === 'string' ? entry.completedAt : NaN);
    const from = Number.isNaN(completed.getTime()) || completed > now ? now : completed;
    rows.push({
      user_id: user.id,
      item_id: itemId,
      source: 'course',
      course_id: courseId,
      lesson_id: lessonId,
      box: 0,
      due_at: dueAtForBox(0, from),
    });
  }

  if (rows.length) {
    const { error: upErr } = await reviewsDb
      .from('review_items')
      .upsert(rows, { onConflict: 'user_id,item_id', ignoreDuplicates: true });
    if (upErr) throw error(500, `reviews enroll: ${upErr.message}`);
  }
  return json({ enrolled: rows.length });
};
