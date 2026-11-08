import { get, writable } from 'svelte/store';
import { progressPersistenceEnabled } from '$lib/progressPersistence';
import { lessonKey, TACTICS_COURSES } from './catalog';

// Per lesson: which puzzles have been solved, and which of those first try.
// Kept in this browser, like the other course progress, until it syncs.
const KEY = 'cc-tactics-progress';

export interface LessonProgress { solved: string[]; firstTry: string[] }
export type TacticsProgress = Record<string, LessonProgress>;

function read(): TacticsProgress {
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
export const loadTacticsProgress = () => tacticsProgress.set(read());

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
}

/** A lesson is done when every puzzle in it is solved. */
export const lessonDone = (progress: TacticsProgress, courseId: string, lessonId: string, count: number): boolean =>
  (progress[lessonKey(courseId, lessonId)]?.solved.length ?? 0) >= count;

export interface TacticsTotals { puzzlesSolved: number; lessonsDone: number; lessons: number; puzzles: number }

export function tacticsTotals(progress: TacticsProgress): TacticsTotals {
  let puzzlesSolved = 0, lessonsDone = 0, lessons = 0, puzzles = 0;
  for (const course of TACTICS_COURSES) {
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
