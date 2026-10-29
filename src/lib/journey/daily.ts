/**
 * The Daily Endgame: one position, the same for everyone, each UTC day.
 * Pure helpers shared by the server (which deals it) and the pages (which
 * show the streak and the share text).
 */

/** Day #1. Sessions before this date can't be dailies (the retired workout shared the table). */
export const DAILY_EPOCH = '2026-10-29';
/** Puzzles in one daily: about two minutes. */
export const DAILY_SIZE = 3;
const DAY_MS = 86_400_000;

export const utcDate = (now: Date = new Date()): string => now.toISOString().slice(0, 10);

/** 1 on the epoch day, counting up. */
export function dailyNumber(date: string): number {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${DAILY_EPOCH}T00:00:00Z`)) / DAY_MS) + 1;
}

export function msUntilNextDaily(now: Date = new Date()): number {
  const next = Date.parse(`${utcDate(now)}T00:00:00Z`) + DAY_MS;
  return Math.max(0, next - now.getTime());
}

/** "5h 12m" / "42m" until the next one. */
export function formatCountdown(ms: number): string {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  const h = Math.floor(minutes / 60);
  return h > 0 ? `${h}h ${minutes % 60}m` : `${minutes}m`;
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/**
 * Which of `count` candidates is today's. A stride coprime with `count`
 * visits every candidate before repeating one, but out of sequence, so the
 * easy and hard skills are mixed instead of arriving in blocks.
 */
export function dailyIndex(dayNumber: number, count: number): number {
  if (count <= 1) return 0;
  const stride = [5, 7, 11, 13, 17, 19, 23].find((candidate) => gcd(candidate, count) === 1) ?? 1;
  return (((dayNumber - 1) * stride) % count + count) % count;
}

export interface DailyStreak { current: number; longest: number; doneToday: boolean }

/**
 * Consecutive days with a finished daily. Not having played yet today
 * doesn't break the streak; missing yesterday does.
 */
export function dailyStreak(finishedDates: readonly string[], today: string): DailyStreak {
  const days = [...new Set(finishedDates)].sort();
  const doneToday = days.includes(today);
  const dayBefore = (date: string) => utcDate(new Date(Date.parse(`${date}T00:00:00Z`) - DAY_MS));
  let current = 0;
  for (let cursor = doneToday ? today : dayBefore(today); days.includes(cursor); cursor = dayBefore(cursor)) current += 1;
  let longest = 0;
  let run = 0;
  days.forEach((date, i) => {
    run = i > 0 && dayBefore(date) === days[i - 1] ? run + 1 : 1;
    longest = Math.max(longest, run);
  });
  return { current, longest: Math.max(longest, current), doneToday };
}

/** Plain text, no emoji: it is pasted into chats, and phones draw emoji in their own style. */
export function dailyShareText(params: { number: number; results: readonly boolean[]; streak: number; personal?: boolean }): string {
  const solved = params.results.filter(Boolean).length;
  const streak = params.streak >= 2 ? `, ${params.streak}-day streak` : '';
  const tail = params.personal ? 'Built from my weakest endgames.' : 'Can you beat it?';
  return `ConvertChess Daily #${params.number}: ${solved}/${params.results.length} solved${streak}. ${tail}`;
}
