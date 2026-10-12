import type { ChallengeFile, LessonChallenge } from '$lib/challenges/types';
import type { Course, Line } from '$lib/courses/types';

// Vite eagerly bundles these JSON files into server output. They are outside
// static/, so adapter-node never copies them to a public URL, and importing
// this module from client code is forbidden by SvelteKit's $lib/server guard.
const courseModules = import.meta.glob('../../../content/courses/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, Course>;

const challengeModules = import.meta.glob('../../../content/challenges/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, ChallengeFile>;

const courses = new Map<string, Course>();
for (const course of Object.values(courseModules)) courses.set(course.id, course);

const challenges = new Map<string, ChallengeFile>();
for (const file of Object.values(challengeModules)) challenges.set(file.courseId, file);

export function protectedCourse(courseId: string): Course | null {
  return courses.get(courseId) ?? null;
}

function lessonLines(course: Course, lessonId: string): Line[] {
  const entry = course.lines.find((line) => line.id === lessonId);
  if (!entry) return [];

  // A custom multi-example lesson may continue through several lines sharing
  // a sequence id. Deliver that one lesson's sequence, never neighbouring
  // Premium lessons from the same course.
  const sequenceId = entry.sequenceId;
  if (!sequenceId) return [entry];
  return course.lines.filter((line) => line.id === lessonId || line.sequenceId === sequenceId);
}

/** A course-shaped payload containing only the one authorized lesson. */
export function protectedLessonCourse(courseId: string, lessonId: string): Course | null {
  const course = protectedCourse(courseId);
  if (!course) return null;
  const lines = lessonLines(course, lessonId);
  if (!lines.length) return null;
  return { ...course, learnLineIds: [lessonId], lines };
}

export function protectedLessonLineIds(courseId: string, lessonId: string): string[] {
  return protectedLessonCourse(courseId, lessonId)?.lines.map((line) => line.id) ?? [];
}

export function protectedLessonChallenge(courseId: string, lessonId: string): LessonChallenge | null {
  return challenges.get(courseId)?.challenges?.[lessonId] ?? null;
}

export function hasProtectedLessonChallenge(courseId: string, lessonId: string): boolean {
  return protectedLessonChallenge(courseId, lessonId) !== null;
}
