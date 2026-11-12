/**
 * The free tier is the whole product with a daily amount, never a cut-down version:
 *   1. Free courses are free in full. A Premium course's lessons open too: a free account gets
 *      FREE_PREMIUM_LESSONS_PER_DAY of them a day (a guest makes a free account first).
 *   2. A free course's games (Convert It, Hold the Draw, Safe or Blunder) and Mastery Test have no limit; a Premium
 *      course's have the daily plays below.
 *   3. Positions from the player's own games (the weekly plan, the replays, Win it again): FREE_GAME_POSITIONS_PER_DAY.
 *   4. One full game review a day (two on the first day).
 * Daily counts reset at UTC midnight. Premium is unlimited.
 */
export const FREE_PREMIUM_LESSONS_PER_DAY = 2;
/** Positions from the player's own games a free account plays each day, across every trainer. */
export const FREE_GAME_POSITIONS_PER_DAY = 5;

export const FREE_DAILY_PLAYS = 3;

/** Free and guest runs per Arcade game per day. */
export const FREE_RUNS_PER_MODE_PER_DAY = FREE_DAILY_PLAYS;
export const FREE_SAFE_OR_BLUNDER_RUNS_PER_DAY = 5;

/** Free arcade allowance; each mode has its own UTC-day counter. */
export function freeArcadeDailyLimit(mode: string): number {
  return mode === 'safe-or-blunder' ? FREE_SAFE_OR_BLUNDER_RUNS_PER_DAY : FREE_RUNS_PER_MODE_PER_DAY;
}

/** Full move-by-move game reviews a free account gets each day (UTC). Insights are always free. */
export const FREE_GAME_REVIEWS_PER_DAY = 1;
/** A new player gets one more in their first 24 hours, so the first impression is generous. */
export const FIRST_DAY_GAME_REVIEWS = 2;
const FIRST_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Free reviews allowed today: two while the account (or, for a guest, this browser) is under 24 hours old, one after.
 * `firstSeen` is when the account was created, or when a guest first used the site.
 */
export function gameReviewsAllowed(firstSeen: string | null | undefined, now: Date = new Date()): number {
  const started = Date.parse(firstSeen ?? '');
  const age = now.getTime() - started;
  return Number.isFinite(started) && age >= -60_000 && age < FIRST_DAY_MS ? FIRST_DAY_GAME_REVIEWS : FREE_GAME_REVIEWS_PER_DAY;
}

/** Positions in a one-skill practice session. */
export const SKILL_SESSION_SIZE = 3;

/** Premium abuse circuit-breaker; presented as unlimited normal use. */
export const PREMIUM_RUNS_PER_MODE_PER_DAY = 9_999;

/** The free tier's daily rule, in words. */
export const FREE_RUNS_COPY = `${FREE_PREMIUM_LESSONS_PER_DAY} Premium lessons a day, unlimited free courses and their games`;


