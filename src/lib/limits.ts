/**
 * The free tier is two rules:
 *   1. Free courses are free in full; every Premium lesson can be sampled
 *      through its first two examples (see entitlements.ts).
 *   2. FREE_DAILY_PLAYS a day of each course game (Convert It, Hold the Draw,
 *      Safe or Blunder) and of Mastery Tests on Premium courses. A free
 *      course's games and Mastery Test have no daily limit.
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

/** Free and guest Endgame Rating Tests per day (UTC). */
export const FREE_RATING_TESTS_PER_DAY = 1;
/** New accounts get two introductory tests in total; guests must sign up after the first. */
export const FREE_INTRO_RATING_TESTS = 2;
/** A guest can finish one test before an account is required for the second. */
export const GUEST_INTRO_RATING_TESTS = 1;
/** Mastery Tests on Premium courses a free player or guest can start per day. */
export const FREE_SKILL_SESSIONS_PER_DAY = FREE_DAILY_PLAYS;
/** Positions in a one-skill practice session. */
export const SKILL_SESSION_SIZE = 3;

/** Premium abuse circuit-breaker; presented as unlimited normal use. */
export const PREMIUM_RUNS_PER_MODE_PER_DAY = 9_999;

/** The free tier's daily rule, in words. */
export const FREE_RUNS_COPY = `unlimited games and Mastery Tests on the free courses (${FREE_DAILY_PLAYS} plays a day of each on the rest), plus one rating test a day`;
