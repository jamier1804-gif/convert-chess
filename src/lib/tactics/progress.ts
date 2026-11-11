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

/** Union of two progress maps: a puzzle solved (or solved first try) in either is kept. */
export function mergeTacticsProgress(a: TacticsProgress, b: TacticsProgress): TacticsProgress {
  const out: TacticsProgress = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const solved = [...new Set([...(a[key]?.solved ?? []), ...(b[key]?.solved ?? [])])];
    const firstTry = [...new Set([...(a[key]?.firstTry ?? []), ...(b[key]?.firstTry ?? [])])].filter((id) => solved.includes(id));
    out[key] = { solved, firstTry };
  }
  return out;
}

// A guest's progress lives only in memory. When they choose to create an
// account, the sign-up itself can reload the page (Google sends them away and
// back), which would lose the lesson they just finished: the very thing they
// are signing up to keep. So the moment they tap "Save", the in-memory progress
// is parked in sessionStorage (this tab only, gone when it closes), and the
// first sync after sign-in folds it into the account. Nothing is stored for a
// guest who never asks.
export const GUEST_HANDOFF_KEY = 'cc-tactics-guest-handoff';

/** Park the guest's in-memory progress for the sign-up round trip. */
export function stashGuestTacticsProgress(): void {
  const current = get(tacticsProgress);
  if (!Object.keys(current).length) return;
  try { sessionStorage.setItem(GUEST_HANDOFF_KEY, JSON.stringify(current)); } catch { /* storage disabled */ }
}

/** The parked guest progress, if any. */
export function readGuestHandoff(): TacticsProgress {
  try { return sanitizeTacticsProgress(JSON.parse(sessionStorage.getItem(GUEST_HANDOFF_KEY) ?? 'null')); } catch { return {}; }
}

export function clearGuestHandoff(): void {
  try { sessionStorage.removeItem(GUEST_HANDOFF_KEY); } catch { /* storage disabled */ }
}

/**
 * Everything this browser knows for the account sync: what is saved, what is
 * in memory (a signed-in player's latest solves before they were written), and
 * what a guest parked when they signed up.
 */
export function tacticsProgressForSync(): TacticsProgress {
  return mergeTacticsProgress(mergeTacticsProgress(readTacticsProgress(), get(tacticsProgress)), readGuestHandoff());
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
