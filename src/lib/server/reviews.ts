// Server half of lesson reviews: row mapping and course lookups shared by
// the /api/reviews endpoints. Scheduling rules live in $lib/reviews/schedule.

import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import type { Course } from '$lib/courses/types';
import { reviewableLessonIds, type ReviewItem, type ReviewSource } from '$lib/reviews/schedule';

export const reviewsDb = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const REVIEW_COLUMNS =
  'item_id, source, course_id, lesson_id, box, due_at, reps, lapses, last_result, last_reviewed_at';

export interface ReviewRow {
  item_id: string;
  source: ReviewSource;
  course_id: string;
  lesson_id: string;
  box: number;
  due_at: string;
  reps: number;
  lapses: number;
  last_result: 'pass' | 'fail' | null;
  last_reviewed_at: string | null;
}

export function toReviewItem(row: ReviewRow): ReviewItem {
  return {
    itemId: row.item_id,
    source: row.source,
    courseId: row.course_id,
    lessonId: row.lesson_id,
    box: row.box,
    dueAt: new Date(row.due_at).toISOString(),
    reps: row.reps,
    lapses: row.lapses,
    lastResult: row.last_result,
    lastReviewedAt: row.last_reviewed_at ? new Date(row.last_reviewed_at).toISOString() : null,
  };
}

// Course JSON is static and only changes on deploy, so the lesson list per
// course is safe to memoise for the life of the process.
const lessonIdsByCourse = new Map<string, Set<string> | null>();

/** The guided lesson ids of a shipped course, or null if no such course. */
export async function courseLessonIds(fetchFn: typeof fetch, courseId: string): Promise<Set<string> | null> {
  if (lessonIdsByCourse.has(courseId)) return lessonIdsByCourse.get(courseId) ?? null;
  const res = await fetchFn(`/courses/${encodeURIComponent(courseId)}.json`);
  if (!res.ok) {
    if (res.status === 404) lessonIdsByCourse.set(courseId, null);
    return null;
  }
  const course = (await res.json()) as Course;
  const ids = new Set(reviewableLessonIds(course));
  lessonIdsByCourse.set(courseId, ids);
  return ids;
}
