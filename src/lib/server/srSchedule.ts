// Spaced-repetition interval math for diagnosis drills.
//
// Each moment has a "correct streak" = consecutive correct answers since the
// last wrong attempt. We map that streak to a review interval in days:
//
//   streak 0 (new, or just got it wrong)  → 1 day
//   streak 1                              → 3 days
//   streak 2                              → 7 days
//   streak 3                              → 21 days
//   streak 4+                             → graduated (no further review)
//
// Graduated moments fall out of the queue. They're not deleted from the
// skills table — the user's overall mastery rating keeps rising — but they
// stop eating drill slots, freeing room for newer weaknesses.

export const SR_INTERVALS_DAYS = [1, 3, 7, 21];
export const SR_GRADUATION_STREAK = SR_INTERVALS_DAYS.length;
export const SR_DAILY_TARGET = 10;

export interface NextSchedule {
  graduated: boolean;
  intervalDays: number;
  nextDate: string;        // YYYY-MM-DD (UTC-anchored, formatted from localDate)
  newStreak: number;
}

export function computeNextSchedule(
  prevStreak: number,
  wasCorrect: boolean,
  localDate: string,
): NextSchedule {
  const newStreak = wasCorrect ? prevStreak + 1 : 0;
  if (newStreak >= SR_GRADUATION_STREAK) {
    return { graduated: true, intervalDays: 0, nextDate: localDate, newStreak };
  }
  const intervalDays = SR_INTERVALS_DAYS[newStreak] ?? 1;
  return {
    graduated: false,
    intervalDays,
    nextDate: addDays(localDate, intervalDays),
    newStreak,
  };
}

export function addDays(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}
