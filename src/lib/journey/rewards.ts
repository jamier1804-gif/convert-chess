/**
 * XP and streak rules for the Endgame Journey. XP rewards meaningful,
 * first-time progress; each reward has a key and is paid at most once.
 * A streak counts consecutive days with real training, never just a visit.
 *
 * Time zone policy: an active day is the player's own calendar date, sent
 * by their device. The server only accepts a date within a day of its own
 * UTC date, so it can't be used to backfill a streak.
 */

export const XP_REWARDS = {
  /** First completion of a lesson. Replays earn nothing (but still count as an active day). */
  lesson: 25,
  /** First completion of a lesson's practice drills. */
  challenge: 10,
  /** First pass of a level exam. */
  examPass: 100,
  /** The daily workout, once per day. */
  workout: 40,
  /** A skill practice session, once per skill per day. */
  skill: 10,
} as const;

/** Achievement threshold for the training-streak badge. */
export const STREAK_BADGE_DAYS = 7;

const DAY_MS = 86_400_000;
const isYmd = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

/** A device's local date, if it's within a day of the server's UTC date. */
export function acceptLocalDate(value: unknown, nowMs = Date.now()): string | null {
  if (!isYmd(value)) return null;
  const diff = Math.abs(Date.parse(`${value}T12:00:00Z`) - nowMs);
  return diff <= 1.5 * DAY_MS ? value : null;
}

/** The device's local date, YYYY-MM-DD. */
export function localYmd(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function previousDay(ymd: string): string {
  return new Date(Date.parse(`${ymd}T00:00:00Z`) - DAY_MS).toISOString().slice(0, 10);
}

export interface StreakInfo {
  /** Consecutive active days ending today, or yesterday if today isn't done yet. */
  current: number;
  longest: number;
  activeToday: boolean;
}

export function streakFrom(activeDays: Iterable<string>, today: string): StreakInfo {
  const days = new Set([...activeDays].filter(isYmd));
  const activeToday = days.has(today);
  let current = 0;
  let cursor = activeToday ? today : previousDay(today);
  while (days.has(cursor)) { current += 1; cursor = previousDay(cursor); }

  let longest = 0;
  let run = 0;
  let last: string | null = null;
  for (const day of [...days].sort()) {
    run = last !== null && previousDay(day) === last ? run + 1 : 1;
    longest = Math.max(longest, run);
    last = day;
  }
  return { current, longest: Math.max(longest, current), activeToday };
}
