// How many lessons there are, and how many are fully free.
import catalogJson from '../../static/lesson-catalog.json';
import { freeLessonKeys } from '$lib/courses/entitlements';
import type { TracksFile } from '$lib/courses/types';
import { LEVELS } from '$lib/levels';
import { isFreeSkill } from '$lib/courses/entitlements';
import { ALL_PUZZLE_COURSES } from '$lib/tactics/registry';

/** `courseId:lessonId` for every one-example lesson, which is free in full. */
export const FREE_LESSON_KEYS: ReadonlySet<string> = freeLessonKeys(catalogJson as TracksFile);

const ALL_LESSON_KEYS = new Set(LEVELS.flatMap((level) => level.skills.flatMap((skill) => skill.lessons.map((lesson) => `${lesson.courseId}:${lesson.lessonId}`))));

export const LESSON_COUNTS = {
  total: ALL_LESSON_KEYS.size,
  free: [...ALL_LESSON_KEYS].filter((key) => FREE_LESSON_KEYS.has(key)).length,
  premium: [...ALL_LESSON_KEYS].filter((key) => !FREE_LESSON_KEYS.has(key)).length,
} as const;

/** The courses of Tactics, Openings and Strategy, and how many are free in full. */
export const PUZZLE_COUNTS = {
  courses: ALL_PUZZLE_COURSES.length,
  free: ALL_PUZZLE_COURSES.filter((course) => isFreeSkill(course.id)).length,
  lessons: ALL_PUZZLE_COURSES.reduce((n, course) => n + course.lessons.length, 0),
} as const;

/** Endgame courses on the homepage (the 1000 chapter is hidden there). */
const CATALOGUE_SKILLS = LEVELS.filter((level) => level.id !== 1000).flatMap((level) => level.skills);

/** Every course on the site, across the four subjects, and how many are free in full. */
export const COURSE_COUNTS = {
  total: CATALOGUE_SKILLS.length + PUZZLE_COUNTS.courses,
  free: CATALOGUE_SKILLS.filter((skill) => isFreeSkill(skill.id)).length + PUZZLE_COUNTS.free,
} as const;

/** "20 courses: 6 free in full, the rest Premium" */
export const LESSON_COUNT_LINE = `${COURSE_COUNTS.total} courses: ${COURSE_COUNTS.free} free in full, the rest Premium`;

/**
 * Every example across the library, which is how the course pages and the
 * pricing page count a "lesson". Public copy quotes this one number; a test
 * checks it against content/courses.
 */
export const LESSON_EXAMPLE_TOTAL = 185;

/** Every lesson across the four subjects: the endgame examples plus the taught lessons of Tactics, Openings and Strategy. */
export const ALL_LESSON_TOTAL = LESSON_EXAMPLE_TOTAL + PUZZLE_COUNTS.lessons;
