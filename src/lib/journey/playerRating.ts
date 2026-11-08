import { combinedTestRating, ONE_TEST_SD, type EstimatePoint, type RatingTestResult } from './estimate';

/**
 * The player's one level, from every finished rating test behind it: the
 * 30 day average combinedTestRating has always used. There is one rating for
 * all of chess, so it does not matter what a test drew its positions from.
 */
export interface PlayerRating {
  /** Null until a test has been finished. */
  rating: number | null;
  tests: number;
  lastAt: string | null;
  /** The level as it stood after each day a test was finished, oldest first (see levelHistory). */
  history: EstimatePoint[];
}

/** Most points sent: a year of daily tests would be more than a chart can show. */
export const HISTORY_POINTS = 60;

/**
 * The level after each day it was tested: the same 30 day average the level
 * itself uses, replayed up to that day's last test. The margin is one test's
 * typical spread divided by the square root of the tests behind the average.
 */
export function levelHistory(tests: readonly RatingTestResult[]): EstimatePoint[] {
  const ordered = [...tests].sort((a, b) => a.at.localeCompare(b.at));
  const lastOfDay = new Map<string, RatingTestResult>();
  for (const test of ordered) lastOfDay.set(test.at.slice(0, 10), test);
  const points: EstimatePoint[] = [];
  for (const [date, test] of lastOfDay) {
    const combined = combinedTestRating(ordered.filter((t) => t.at <= test.at));
    if (!combined) continue;
    points.push({ date, elo: combined.rating, margin: Math.round(ONE_TEST_SD / Math.sqrt(combined.tests) / 10) * 10, tested: true });
  }
  return points.slice(-HISTORY_POINTS);
}

export interface RatingRow { kind: string; score: number | null; finished_at: string | null }

/** Finished rating tests only: unfinished ones, other session kinds and rows with no score are not evidence. */
export function finishedTests(rows: readonly RatingRow[]): RatingTestResult[] {
  return rows
    .filter((row) => row.kind === 'rating' && row.finished_at && row.score != null)
    .map((row) => ({ at: row.finished_at!, rating: row.score! }));
}

export function playerRating(rows: readonly RatingRow[]): PlayerRating {
  const tests = finishedTests(rows);
  return {
    rating: combinedTestRating(tests)?.rating ?? null,
    tests: tests.length,
    lastAt: tests.reduce<string | null>((latest, t) => (!latest || t.at > latest ? t.at : latest), null),
    history: levelHistory(tests),
  };
}
