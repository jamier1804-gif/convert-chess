/** Free and guest allowance, per practice mode, resetting at UTC midnight. */
export const FREE_RUNS_PER_MODE_PER_DAY = 3;

/** Premium abuse circuit-breaker; presented as unlimited normal use. */
export const PREMIUM_RUNS_PER_MODE_PER_DAY = 9_999;

export const FREE_RUNS_COPY = `${FREE_RUNS_PER_MODE_PER_DAY} free runs a day in every mode`;
