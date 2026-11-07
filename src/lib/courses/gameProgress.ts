// Which of a course's own positions the player has solved in each course
// game (Convert It, Hold the Draw, Safe or Blunder). It feeds the "3/25"
// counts on the lesson panel's game tiles.
//
// Like the other course progress, it's only kept for signed-in players
// (see progressPersistence.ts). It lives in localStorage and syncs across
// the account's devices through the progress blob (see progressSync.ts).

import { progressPersistenceEnabled } from '$lib/progressPersistence';

export type CourseGame = 'convert-it' | 'hold-the-draw' | 'safe-or-blunder' | 'puzzles';

export const COURSE_GAMES_KEY = 'cc-course-games';

type Solved = Record<string, string[]>; // `${game}:${skillId}` -> position ids

function read(): Solved {
  if (!progressPersistenceEnabled()) return {};
  try {
    const parsed = JSON.parse(localStorage.getItem(COURSE_GAMES_KEY) ?? '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

/** Remember that this position of the course was solved in this game. */
export function recordCourseGameSolve(game: CourseGame, skillId: string, positionId: string | number): void {
  if (!progressPersistenceEnabled()) return;
  const all = read();
  const key = `${game}:${skillId}`;
  const id = String(positionId);
  const ids = all[key] ?? [];
  if (ids.includes(id)) return;
  all[key] = [...ids, id];
  try { localStorage.setItem(COURSE_GAMES_KEY, JSON.stringify(all)); } catch { return; /* storage unavailable */ }
  import('$lib/stores/progressSync').then(({ pushProgress }) => pushProgress()).catch(() => { /* ignore */ });
}

/** How many of the course's positions are solved in this game. */
export function courseGameSolved(game: CourseGame, skillId: string): number {
  return read()[`${game}:${skillId}`]?.length ?? 0;
}

/** The ids of the course's positions already solved in this game. */
export function courseGameSolvedIds(game: CourseGame, skillId: string): Set<string> {
  return new Set(read()[`${game}:${skillId}`] ?? []);
}
