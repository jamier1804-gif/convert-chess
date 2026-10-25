import type { ChallengeFile, LessonChallenge } from '$lib/challenges/types';
import type { Course, Line } from '$lib/courses/types';

// Keep protected JSON outside static/ and split it into server-only chunks.
// Loading every course and challenge eagerly made the first lesson request
// parse the entire paid catalogue. These lazy loaders fetch only the requested
// course/challenge while preserving SvelteKit's $lib/server boundary.
const courseModules = import.meta.glob('../../../content/courses/*.json', {
  import: 'default',
}) as Record<string, () => Promise<Course>>;

const challengeModules = import.meta.glob('../../../content/challenges/*.json', {
  import: 'default',
}) as Record<string, () => Promise<ChallengeFile>>;

function contentId(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1, -'.json'.length);
}

const courseLoaders = new Map(
  Object.entries(courseModules).map(([path, load]) => [contentId(path), load]),
);
const challengeLoaders = new Map(
  Object.entries(challengeModules).map(([path, load]) => [contentId(path), load]),
);
const courseCache = new Map<string, Promise<Course | null>>();
const challengeCache = new Map<string, Promise<ChallengeFile | null>>();

export function protectedCourse(courseId: string): Promise<Course | null> {
  const cached = courseCache.get(courseId);
  if (cached) return cached;
  const load = courseLoaders.get(courseId);
  const pending = load ? load().then((course) => course ?? null) : Promise.resolve(null);
  courseCache.set(courseId, pending);
  return pending;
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
export async function protectedLessonCourse(courseId: string, lessonId: string): Promise<Course | null> {
  const course = await protectedCourse(courseId);
  if (!course) return null;
  const lines = lessonLines(course, lessonId);
  if (!lines.length) return null;
  return { ...course, learnLineIds: [lessonId], lines };
}

/**
 * The free preview of a Premium lesson: only its first example, for lessons
 * with more than one (a one-example lesson has nothing left to sell after
 * it). Null when there's no preview. The rest never leaves the server.
 */
export async function previewLessonCourse(courseId: string, lessonId: string): Promise<{ course: Course; totalExamples: number } | null> {
  const full = await protectedLessonCourse(courseId, lessonId);
  if (!full || full.lines.length < 2) return null;
  const first = full.lines.find((line) => line.id === lessonId) ?? full.lines[0];
  return { course: { ...full, lines: [first] }, totalExamples: full.lines.length };
}

/** How many examples a lesson has (1 for a single-position lesson, 0 if unknown). */
export async function lessonExampleCount(courseId: string, lessonId: string): Promise<number> {
  return (await protectedLessonCourse(courseId, lessonId))?.lines.length ?? 0;
}

export async function protectedLessonLineIds(courseId: string, lessonId: string): Promise<string[]> {
  return (await protectedLessonCourse(courseId, lessonId))?.lines.map((line) => line.id) ?? [];
}

async function protectedChallenges(courseId: string): Promise<ChallengeFile | null> {
  const cached = challengeCache.get(courseId);
  if (cached) return cached;
  const load = challengeLoaders.get(courseId);
  const pending = load ? load().then((file) => file ?? null) : Promise.resolve(null);
  challengeCache.set(courseId, pending);
  return pending;
}

export async function protectedLessonChallenge(courseId: string, lessonId: string): Promise<LessonChallenge | null> {
  return (await protectedChallenges(courseId))?.challenges?.[lessonId] ?? null;
}

export async function hasProtectedLessonChallenge(courseId: string, lessonId: string): Promise<boolean> {
  return (await protectedLessonChallenge(courseId, lessonId)) !== null;
}
