// The Daily Endgame: one winning position a day, the same for everyone, one
// attempt against Maia. The result is a number of moves (fewer is better, a
// loss is worse than any win), ranked against everyone who played that day
// and shareable as a spoiler-free emoji line, like Wordle's grid.
//
// Pure helpers shared by the page and the server; days are UTC dates.

/** Daily #1. */
export const DAILY_EPOCH = '2026-11-02';

export const dayKey = (date: Date = new Date()): string => date.toISOString().slice(0, 10);

const DAY_MS = 86_400_000;

/** The daily's number for a UTC day ("2026-11-02" is #1). */
export function dailyNumber(day: string): number {
  // Never below #1: a launch a few hours before the epoch day still starts at #1.
  return Math.max(1, Math.round((Date.parse(day) - Date.parse(DAILY_EPOCH)) / DAY_MS) + 1);
}

/** Milliseconds until the next UTC midnight: when tomorrow's position opens. */
export function msUntilNextDay(now: number = Date.now()): number {
  return DAY_MS - (now % DAY_MS);
}

/** How a finished attempt went. `moves` is the player's own moves; `best` is what perfect play needs. */
export interface DailyOutcome { won: boolean; moves: number; best: number }

/** Lower is better: every win ranks ahead of every loss, then fewer moves. */
const rankOf = (outcome: Pick<DailyOutcome, 'won' | 'moves'>): number => (outcome.won ? outcome.moves : 1000);

/** Players this small a crowd aren't a fair comparison yet. */
export const MIN_PLAYERS_FOR_RANK = 5;

/**
 * The share of the day's players you beat (0-100): strictly worse results
 * than yours, out of everyone who played including you. Null until enough
 * people have played for the number to mean something.
 */
export function beatPercent(others: readonly Pick<DailyOutcome, 'won' | 'moves'>[], mine: Pick<DailyOutcome, 'won' | 'moves'>): number | null {
  const total = others.length + 1;
  if (total < MIN_PLAYERS_FOR_RANK) return null;
  const worse = others.filter((other) => rankOf(other) > rankOf(mine)).length;
  return Math.round((100 * worse) / total);
}

/**
 * Consecutive UTC days played, counted back from today, or from yesterday if
 * today's isn't played yet (the streak is still alive until the day ends).
 */
export function streakFromDays(playedDays: readonly string[], today: string): number {
  const played = new Set(playedDays);
  let cursor = Date.parse(today);
  if (!played.has(today)) cursor -= DAY_MS;
  let streak = 0;
  while (played.has(new Date(cursor).toISOString().slice(0, 10))) {
    streak += 1;
    cursor -= DAY_MS;
  }
  return streak;
}

/** Longest run in a set of UTC day keys, regardless of whether it is current. */
export function longestStreakFromDays(playedDays: readonly string[]): number {
  const days = [...new Set(playedDays)].sort();
  let longest = 0;
  let run = 0;
  let previous = Number.NaN;
  for (const day of days) {
    const timestamp = Date.parse(day);
    run = timestamp - previous === DAY_MS ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = timestamp;
  }
  return longest;
}

/**
 * One mark per move for the pasted text: a solid square up to perfect play,
 * a hollow one for each extra move, a cross for each move of a loss. Plain
 * typographic characters, not emoji: emoji draw as each phone's own default
 * set (the neon version of this is the picture, see squaresOf).
 */
export function moveSquares(outcome: DailyOutcome): string {
  if (!outcome.won) return '×'.repeat(Math.max(1, Math.min(outcome.moves, 9)));
  const solid = Math.min(outcome.moves, outcome.best);
  return '■'.repeat(solid) + '□'.repeat(Math.min(Math.max(0, outcome.moves - outcome.best), 9));
}

export type SquareKind = 'perfect' | 'extra' | 'miss';

/** The same squares as kinds, for the on-screen row and the share picture. */
export function squaresOf(outcome: DailyOutcome): SquareKind[] {
  if (!outcome.won) return Array<SquareKind>(Math.max(1, Math.min(outcome.moves, 9))).fill('miss');
  return [
    ...Array<SquareKind>(Math.min(outcome.moves, outcome.best)).fill('perfect'),
    ...Array<SquareKind>(Math.min(Math.max(0, outcome.moves - outcome.best), 9)).fill('extra'),
  ];
}

export interface DailyShare {
  number: number;
  outcome: DailyOutcome;
  beat: number | null;
  streak: number;
  url: string;
}

/** The one-line joke on a result, the same on the page, the picture and the pasted text. */
export function dailyVerdict(outcome: DailyOutcome): string {
  if (!outcome.won) return 'The king had plot armor';
  return outcome.moves <= outcome.best ? 'Zero notes' : 'Scenic route, still counts';
}

/** The text a player pastes: no position, no moves, so it spoils nothing. */
export function shareText({ number, outcome, beat, streak, url }: DailyShare): string {
  const lines = [`ConvertChess Daily #${number}`];
  const verdict = dailyVerdict(outcome);
  if (!outcome.won) lines.push(`${verdict}: the win slipped`);
  else if (outcome.moves <= outcome.best) lines.push(`Converted in ${outcome.moves} moves: perfect. ${verdict}.`);
  else lines.push(`Converted in ${outcome.moves} moves (best: ${outcome.best}). ${verdict}.`);
  lines.push(moveSquares(outcome));
  const extras = [beat !== null ? `Beat ${beat}% of players` : null, streak > 1 ? `${streak}-day streak` : null].filter(Boolean);
  if (extras.length) lines.push(extras.join(' · '));
  lines.push(url);
  return lines.join('\n');
}

/** "5h 12m", "42m" or "under a minute". */
export function countdownText(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return 'under a minute';
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}
