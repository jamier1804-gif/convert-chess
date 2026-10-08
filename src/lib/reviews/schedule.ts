// Lesson review scheduling — the pure half, shared by the /api/reviews
// endpoints (which own the authoritative state in the review_items table)
// and the /review page (which only displays it).
//
// One review item per finished guided lesson (and, later, per imported-game
// position — that's what `source` is for). A Leitner box per item: a
// remembered review moves it up a box and stretches the gap, a forgotten one
// drops it two boxes rather than all the way back, so one slip after months
// of correct recalls doesn't erase the whole schedule.
//
// Separate from training/spacedRepetition.ts, which schedules broad weak
// *concepts* flagged by diagnostics and lives in the progress blob. This one
// is server-side because it's the core of what Premium pays for and the
// lifecycle-email cron needs to see what's due.

import type { Course, Line } from '$lib/courses/types';
import { courseLearnLines } from '$lib/courses/learnLines';

/** Days until the next review after landing on each box. */
export const REVIEW_INTERVALS_DAYS = [1, 3, 7, 16, 35, 90] as const;
export const MAX_REVIEW_BOX = REVIEW_INTERVALS_DAYS.length - 1;
/** Boxes lost on a forgotten review. */
export const LAPSE_DROP = 2;
/** One daily session — about five minutes of positions. */
export const DAILY_REVIEW_LIMIT = 8;

export type ReviewSource = 'course' | 'game';

export interface ReviewItem {
  itemId: string;
  source: ReviewSource;
  courseId: string;
  lessonId: string;
  box: number;
  dueAt: string;
  reps: number;
  lapses: number;
  lastResult: 'pass' | 'fail' | null;
  lastReviewedAt: string | null;
}

const ID_PART = /^[a-z0-9][a-z0-9-]{0,79}$/;

export function isValidIdPart(value: unknown): value is string {
  return typeof value === 'string' && ID_PART.test(value);
}

export function courseReviewItemId(courseId: string, lessonId: string): string {
  return `course:${courseId}.${lessonId}`;
}

export function clampBox(box: number): number {
  if (!Number.isFinite(box)) return 0;
  return Math.max(0, Math.min(MAX_REVIEW_BOX, Math.trunc(box)));
}

export function nextBox(box: number, passed: boolean): number {
  return passed ? clampBox(box + 1) : clampBox(box - LAPSE_DROP);
}

export function dueAtForBox(box: number, from: Date = new Date()): string {
  const due = new Date(from);
  due.setUTCDate(due.getUTCDate() + REVIEW_INTERVALS_DAYS[clampBox(box)]);
  return due.toISOString();
}

export function isReviewDue(item: Pick<ReviewItem, 'dueAt'>, now: Date = new Date()): boolean {
  return new Date(item.dueAt).getTime() <= now.getTime();
}

/** Today's session: due items, most overdue first, capped. */
export function dailyReviewQueue<T extends Pick<ReviewItem, 'dueAt'>>(
  items: readonly T[],
  now: Date = new Date(),
  limit = DAILY_REVIEW_LIMIT,
): T[] {
  return items
    .filter((item) => isReviewDue(item, now))
    .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime())
    .slice(0, limit);
}

/** Earliest upcoming due date among items not due yet, if any. */
export function nextDueAt(items: readonly Pick<ReviewItem, 'dueAt'>[], now: Date = new Date()): string | null {
  const upcoming = items
    .map((item) => new Date(item.dueAt).getTime())
    .filter((t) => t > now.getTime())
    .sort((a, b) => a - b);
  return upcoming.length ? new Date(upcoming[0]).toISOString() : null;
}

/**
 * A scene that tests the lesson's technique. Experiment scenes (and any
 * scene whose result is a loss) exist to show a bad move failing, so they
 * are never a review position, whatever else marks them.
 */
export function isTestScene(line: Line): boolean {
  return line.sceneRole !== 'experiment' && line.expectedResult !== 'loss' && line.mainLine.length > 0;
}

/**
 * The positions a lesson can be reviewed on. A single-scene lesson is its
 * own test; a chained lesson only counts the scenes its course marks
 * practiceEligible. There's deliberately no fallback to a chained lesson's
 * first scene — that's usually the introduction or a demonstration, so a
 * lesson without marked practice scenes simply isn't reviewable until the
 * course marks some.
 */
export function lessonReviewScenes(course: Course, lessonId: string): Line[] {
  const row = courseLearnLines(course).find((line) => line.id === lessonId);
  if (!row) return [];
  if (!row.sequenceId) return isTestScene(row) ? [row] : [];
  return course.lines
    .filter((line) => line.sequenceId === row.sequenceId && line.practiceEligible && isTestScene(line))
    .sort((a, b) => (a.sequenceIndex ?? 0) - (b.sequenceIndex ?? 0));
}

/** The guided lessons a course can put on the review schedule. */
export function reviewableLessonIds(course: Course): string[] {
  return courseLearnLines(course)
    .map((line) => line.id)
    .filter((id) => lessonReviewScenes(course, id).length > 0);
}

/**
 * Which scene to show for this review. Rotates with the number of reviews
 * already done, so consecutive reviews of a multi-scene lesson test a
 * different position each time.
 */
export function pickReviewScene<T>(scenes: readonly T[], reps: number): T | null {
  if (!scenes.length) return null;
  const index = ((Math.trunc(reps) % scenes.length) + scenes.length) % scenes.length;
  return scenes[index];
}

/** "today" / "tomorrow" / "in 5 days" for a due date. */
export function describeDue(dueAt: string, now: Date = new Date()): string {
  const days = Math.ceil((new Date(dueAt).getTime() - now.getTime()) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${days} days`;
}
