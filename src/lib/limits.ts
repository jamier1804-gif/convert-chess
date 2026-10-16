/** Free and guest allowance, per practice mode, resetting at UTC midnight. */
export const FREE_RUNS_PER_MODE_PER_DAY = 3;

/** Free and guest level exams per day (all levels together). Premium is unlimited. */
export const FREE_EXAMS_PER_DAY = 1;
/** Daily workouts a free player or guest can start per day (Premium: unlimited). */
export const FREE_WORKOUTS_PER_DAY = 1;
/** One-skill practice sessions a free player or guest can start per day (Premium: unlimited). */
export const FREE_SKILL_SESSIONS_PER_DAY = 3;
/** Positions in a one-skill practice session. */
export const SKILL_SESSION_SIZE = 3;

/** Premium abuse circuit-breaker; presented as unlimited normal use. */
export const PREMIUM_RUNS_PER_MODE_PER_DAY = 9_999;

export const FREE_RUNS_COPY = `${FREE_RUNS_PER_MODE_PER_DAY} free runs a day in every mode`;
