import convertLevels from '../../../static/convert-it-levels.json';
import holdLevels from '../../../static/pools/hold-the-draw-levels.json';
import sobPool from '../../../static/pools/course-sob-pool.json';
import puzzlePool from '../../../static/pools/course-puzzle-pool.json';
import { courseTheme, MIN_COURSE_POSITIONS } from '$lib/arcade/courseGames';

// Convert It positions per theme, from the same file the game plays.
const convertByTheme = new Map<string, number>();
for (const entry of convertLevels as { theme?: string }[]) {
  if (entry.theme) convertByTheme.set(entry.theme, (convertByTheme.get(entry.theme) ?? 0) + 1);
}

// Hold the Draw positions per theme, likewise.
const holdByTheme = new Map<string, number>();
for (const entry of holdLevels as { theme?: string }[]) {
  if (entry.theme) holdByTheme.set(entry.theme, (holdByTheme.get(entry.theme) ?? 0) + 1);
}

// Safe or Blunder drills per theme, likewise.
const sobByTheme = new Map<string, number>();
for (const entry of sobPool as { theme?: string }[]) {
  if (entry.theme) sobByTheme.set(entry.theme, (sobByTheme.get(entry.theme) ?? 0) + 1);
}

// Puzzles per theme, likewise.
const puzzlesByTheme = new Map<string, number>();
for (const entry of puzzlePool as { theme?: string }[]) {
  if (entry.theme) puzzlesByTheme.set(entry.theme, (puzzlesByTheme.get(entry.theme) ?? 0) + 1);
}

/** Puzzles a course has (0 when it has too few to offer a mode). */
export function puzzleCount(skillId: string): number {
  const theme = courseTheme(skillId);
  const n = theme ? puzzlesByTheme.get(theme) ?? 0 : 0;
  return n >= MIN_COURSE_POSITIONS ? n : 0;
}

/** Safe or Blunder drills a course has (0 when it has too few to offer a mode). */
export function safeOrBlunderCount(skillId: string): number {
  const theme = courseTheme(skillId);
  const n = theme ? sobByTheme.get(theme) ?? 0 : 0;
  return n >= MIN_COURSE_POSITIONS ? n : 0;
}

/** Hold the Draw positions a course has (0 when it has too few to offer a mode). */
export function holdTheDrawCount(skillId: string): number {
  const theme = courseTheme(skillId);
  const n = theme ? holdByTheme.get(theme) ?? 0 : 0;
  return n >= MIN_COURSE_POSITIONS ? n : 0;
}

/** Convert It positions per course theme (small, safe to send to the browser). */
export function convertThemeCounts(): Record<string, number> {
  return Object.fromEntries(convertByTheme);
}

/** Convert It positions a course has (0 when it has too few to offer a mode). */
export function convertItCount(skillId: string): number {
  const theme = courseTheme(skillId);
  const n = theme ? convertByTheme.get(theme) ?? 0 : 0;
  return n >= MIN_COURSE_POSITIONS ? n : 0;
}

/** Whether Convert It has enough of this course's own positions to offer it. */
export function convertItHasCourse(skillId: string): boolean {
  const theme = courseTheme(skillId);
  return !!theme && (convertByTheme.get(theme) ?? 0) >= MIN_COURSE_POSITIONS;
}
