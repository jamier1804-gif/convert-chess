/**
 * The free tier is two rules:
 *   1. The first two lessons in every Elo tier are free (see entitlements.ts).
 *   2. FREE_DAILY_PLAYS a day of everything you play: each Arcade game, the
 *      Endgame Rating Test, Mastery Tests and the daily workout.
 * Daily counts reset at UTC midnight. Premium is unlimited.
 */
export const FREE_DAILY_PLAYS = 3;

/** Free and guest runs per Arcade game per day. */
export const FREE_RUNS_PER_MODE_PER_DAY = FREE_DAILY_PLAYS;

/** Free and guest Endgame Rating Tests per day. */
export const FREE_EXAMS_PER_DAY = FREE_DAILY_PLAYS;
/** Daily workouts a free player or guest can start per day. */
export const FREE_WORKOUTS_PER_DAY = FREE_DAILY_PLAYS;
/** One-skill practice sessions (Mastery Tests) a free player or guest can start per day. */
export const FREE_SKILL_SESSIONS_PER_DAY = FREE_DAILY_PLAYS;
/** Positions in a one-skill practice session. */
export const SKILL_SESSION_SIZE = 3;

/** Premium abuse circuit-breaker; presented as unlimited normal use. */
export const PREMIUM_RUNS_PER_MODE_PER_DAY = 9_999;

/** The free tier's daily rule, in words. */
export const FREE_RUNS_COPY = `${FREE_DAILY_PLAYS} free plays a day of every game and test`;
