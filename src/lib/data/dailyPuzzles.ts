/**
 * Daily puzzle selection — picks one drill per day from the existing course
 * content, same for all users, resets at midnight UTC.
 *
 * We import directly from the learn-level drill arrays so the positions and
 * step sequences are identical to what users practise in the trainer.
 */

import type { Drill } from '$lib/types';
import { kingPawnL1Drills } from './drills/kingPawnL1';
import { kingPawnL2Drills } from './drills/kingPawnL2';
import { kingPawnL4Drills } from './drills/kingPawnL4';
import { kingPawnL5Drills } from './drills/kingPawnL5';
import { rookEndgameL1Drills } from './drills/rookEndgamesL1';
import { rookEndgameL2Drills } from './drills/rookEndgamesL2';
import { rookEndgameL3Drills } from './drills/rookEndgamesL3';
import { rookEndgameL4Drills } from './drills/rookEndgamesL4';
import { queenPawnL1Drills } from './drills/queenPawnL1';
import { queenPawnL2Drills } from './drills/queenPawnL2';
import { queenPawnL3Drills } from './drills/queenPawnL3';
import { bishopL1Drills } from './drills/bishopL1';
import { bishopL2Drills } from './drills/bishopL2';
import { bishopL3Drills } from './drills/bishopL3';
import { smotheredMateL1Drills } from './drills/smotheredMateL1';

/** Flat pool of all learn-level drills across every course. */
export const PUZZLE_POOL: Drill[] = [
  ...kingPawnL1Drills,
  ...kingPawnL2Drills,
  ...kingPawnL4Drills,
  ...kingPawnL5Drills,
  ...rookEndgameL1Drills,
  ...rookEndgameL2Drills,
  ...rookEndgameL3Drills,
  ...rookEndgameL4Drills,
  ...queenPawnL1Drills,
  ...queenPawnL2Drills,
  ...queenPawnL3Drills,
  ...bishopL1Drills,
  ...bishopL2Drills,
  ...bishopL3Drills,
  ...smotheredMateL1Drills,
];

/** Returns a date string key for today in UTC: "2026-03-28" */
export function todayUTC(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}`;
}

/**
 * Returns today's drill, stable for all users.
 * Cycles through PUZZLE_POOL by day-of-year mod pool length.
 */
export function getTodaysDrill(): Drill {
  const now = new Date();
  const dayOfYear = Math.floor(
    (Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) -
      Date.UTC(now.getUTCFullYear(), 0, 0)) /
      86_400_000
  );
  return PUZZLE_POOL[dayOfYear % PUZZLE_POOL.length];
}
