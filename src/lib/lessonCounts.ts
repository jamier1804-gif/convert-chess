// How many lessons there are, and how many are free, counted from the
// journey itself, so every page states the same numbers ("31 lessons:
// 12 free, 19 Premium") and they can't drift from the library.
import { FREE_LESSONS_PER_TIER } from '$lib/courses/entitlements';
import { LEVELS } from '$lib/levels';

/** `courseId:lessonId` for every lesson a free account can open: the first few of each tier. */
export const FREE_LESSON_KEYS: ReadonlySet<string> = new Set(
  LEVELS.flatMap((level) =>
    level.skills.flatMap((skill) => skill.lessons).slice(0, FREE_LESSONS_PER_TIER).map((lesson) => `${lesson.courseId}:${lesson.lessonId}`),
  ),
);

const ALL_LESSON_KEYS = new Set(LEVELS.flatMap((level) => level.skills.flatMap((skill) => skill.lessons.map((lesson) => `${lesson.courseId}:${lesson.lessonId}`))));

export const LESSON_COUNTS = {
  total: ALL_LESSON_KEYS.size,
  free: [...ALL_LESSON_KEYS].filter((key) => FREE_LESSON_KEYS.has(key)).length,
  premium: [...ALL_LESSON_KEYS].filter((key) => !FREE_LESSON_KEYS.has(key)).length,
} as const;

/** "31 lessons: 12 free, 19 Premium" */
export const LESSON_COUNT_LINE = `${LESSON_COUNTS.total} lessons: ${LESSON_COUNTS.free} free, ${LESSON_COUNTS.premium} Premium`;
