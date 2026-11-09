/**
 * The free tier is two rules:
 *   1. Free courses are free in full; every Premium lesson is locked in full
 *      (see entitlements.ts).
 *   2. A free course's games (Convert It, Hold the Draw, Safe or Blunder) and
 *      Mastery Test have no limit; everything on a Premium course, games and
 *      Mastery Test, is Premium.
 *      The longer Endgame Rating Test has its own limit: one a day.
 * Daily counts reset at UTC midnight. Premium is unlimited.
 */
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

/** Free and guest Endgame Rating Tests per day (UTC). */
export const FREE_RATING_TESTS_PER_DAY = 1;
/** New accounts get two introductory tests in total; guests must sign up after the first. */
export const FREE_INTRO_RATING_TESTS = 2;
/** A guest can finish one test before an account is required for the second. */
export const GUEST_INTRO_RATING_TESTS = 1;
/** Positions in a one-skill practice session. */
export const SKILL_SESSION_SIZE = 3;

/** Premium abuse circuit-breaker; presented as unlimited normal use. */
export const PREMIUM_RUNS_PER_MODE_PER_DAY = 9_999;

/** The free tier's daily rule, in words. */
export const FREE_RUNS_COPY = `unlimited games and Mastery Tests on the free courses, plus ${FREE_RATING_TESTS_PER_DAY} rating tests a day`;
