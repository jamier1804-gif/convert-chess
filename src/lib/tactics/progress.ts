import { get, writable } from 'svelte/store';
import { progressPersistenceEnabled } from '$lib/progressPersistence';
import { lessonKey, TACTICS_COURSES, type TacticsCourse } from './catalog';

// Per lesson: which puzzles have been solved, and which of those first try.
// Kept in this browser, like the other course progress, until it syncs.
export const TACTICS_KEY = 'cc-tactics-progress';
const KEY = TACTICS_KEY;

export interface LessonProgress { solved: string[]; firstTry: string[] }
export type TacticsProgress = Record<string, LessonProgress>;

export function readTacticsProgress(): TacticsProgress {
  if (!progressPersistenceEnabled()) return {};
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export const tacticsProgress = writable<TacticsProgress>({});

/** Load what this browser has saved. Call once the page is in the browser. */
export const loadTacticsProgress = () => tacticsProgress.set(readTacticsProgress());

/** Keep only well-formed lessons from a blob that came from the server or another device. */
export function sanitizeTacticsProgress(value: unknown): TacticsProgress {
  const out: TacticsProgress = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  const ids = (list: unknown): string[] => (Array.isArray(list) ? list.filter((id): id is string => typeof id === 'string') : []);
  for (const [key, entry] of Object.entries(value as Record<string, { solved?: unknown; firstTry?: unknown }>)) {
    if (!entry || typeof entry !== 'object') continue;
    const solved = ids(entry.solved);
    out[key] = { solved, firstTry: ids(entry.firstTry).filter((id) => solved.includes(id)) };
  }
  return out;
}

/** Take progress synced from the account as this browser's own. */
export function replaceTacticsProgress(value: unknown): void {
  const next = sanitizeTacticsProgress(value);
  tacticsProgress.set(next);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage disabled */ }
}

/** Record a solved puzzle. A first-try solve is kept even if it was solved before after a miss. */
export function recordSolved(courseId: string, lessonId: string, puzzleId: string, firstTry: boolean): void {
  const key = lessonKey(courseId, lessonId);
  // Build on what is in memory: a guest's progress lives there for the visit and nowhere else.
  const all = { ...get(tacticsProgress) };
  const entry = all[key] ?? { solved: [], firstTry: [] };
  const next: LessonProgress = {
    solved: entry.solved.includes(puzzleId) ? entry.solved : [...entry.solved, puzzleId],
    firstTry: firstTry && !entry.firstTry.includes(puzzleId) ? [...entry.firstTry, puzzleId] : entry.firstTry,
  };
  all[key] = next;
  tacticsProgress.set(all);
  if (!progressPersistenceEnabled()) return;
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage disabled */ }
  import('$lib/stores/progressSync').then(({ pushProgress }) => pushProgress()).catch(() => { /* synced next time */ });
}

/** A lesson is done when every puzzle in it is solved. */
export const lessonDone = (progress: TacticsProgress, courseId: string, lessonId: string, count: number): boolean =>
  (progress[lessonKey(courseId, lessonId)]?.solved.length ?? 0) >= count;

export interface TacticsTotals { puzzlesSolved: number; lessonsDone: number; lessons: number; puzzles: number }

/** Totals across a subject's courses (Tactics unless told otherwise). */
export function tacticsTotals(progress: TacticsProgress, courses: readonly TacticsCourse[] = TACTICS_COURSES): TacticsTotals {
  let puzzlesSolved = 0, lessonsDone = 0, lessons = 0, puzzles = 0;
  for (const course of courses) {
    for (const lesson of course.lessons) {
      lessons++;
      puzzles += lesson.count;
      const solved = Math.min(progress[lessonKey(course.id, lesson.id)]?.solved.length ?? 0, lesson.count);
      puzzlesSolved += solved;
      if (solved >= lesson.count) lessonsDone++;
    }
  }
  return { puzzlesSolved, lessonsDone, lessons, puzzles };
}
