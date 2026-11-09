// The taught lessons of Tactics, Openings and Strategy, built by scripts/build-teach.mjs. They live on the server only: a
// Premium lesson is sent to a browser after the entitlement check in src/routes/api/learn/taught, never bundled into the page.
import type { TeachLesson } from '$lib/tactics/teach';

interface TeachFile { course: string; lessons: Record<string, TeachLesson> }

const built = import.meta.glob<{ default: TeachFile }>('../tactics/teach/*.json', { eager: true });

export const TEACH_FILES: Record<string, TeachFile> = Object.fromEntries(
  Object.values(built).map((m) => [m.default.course, m.default]),
);

/** The taught part of a lesson, if it has one. */
export const teachLesson = (courseId: string, lessonId: string): TeachLesson | null =>
  TEACH_FILES[courseId]?.lessons[lessonId] ?? null;
