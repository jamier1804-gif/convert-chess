// How many lessons there are, and how many are fully free. Longer lessons
// still include their first example for free.
import catalogJson from '../../static/lesson-catalog.json';
import { freeLessonKeys } from '$lib/courses/entitlements';
import type { TracksFile } from '$lib/courses/types';
import { LEVELS } from '$lib/levels';

/** `courseId:lessonId` for every one-example lesson, which is free in full. */
export const FREE_LESSON_KEYS: ReadonlySet<string> = freeLessonKeys(catalogJson as TracksFile);

const ALL_LESSON_KEYS = new Set(LEVELS.flatMap((level) => level.skills.flatMap((skill) => skill.lessons.map((lesson) => `${lesson.courseId}:${lesson.lessonId}`))));

export const LESSON_COUNTS = {
  total: ALL_LESSON_KEYS.size,
  free: [...ALL_LESSON_KEYS].filter((key) => FREE_LESSON_KEYS.has(key)).length,
  premium: [...ALL_LESSON_KEYS].filter((key) => !FREE_LESSON_KEYS.has(key)).length,
} as const;

/** "31 lessons: every first two examples free" */
export const LESSON_COUNT_LINE = `${LESSON_COUNTS.total} lessons: every first two examples free`;

/**
 * Every example across the library, which is how the course pages and the
 * pricing page count a "lesson". Public copy quotes this one number; a test
 * checks it against content/courses.
 */
export const LESSON_EXAMPLE_TOTAL = 185;
