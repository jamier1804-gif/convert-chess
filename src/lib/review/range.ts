// How far back Insights looks. A count of games (the newest N) or a stretch of
// time (everything in the last 3 months, 6 months, a year).
//
// What a range costs is not the same for every number. Results, games per
// month, endings and opponent countries come free with the game list, so they
// cover the whole range. Move accuracy needs the engine, which runs on the
// player's device at several seconds a game, so only the newest few games in
// any range are graded (plus any graded on an earlier visit, which are
// remembered). The Insights panel says "from X of Y games analysed" for that.

export type RangeId = '15' | '30' | '60' | '3m' | '6m' | '1y';

export interface InsightRange {
  id: RangeId;
  label: string;
  /** A fixed number of the newest games. */
  games?: number;
  /** Or everything this many days back. */
  days?: number;
}

export const RANGES: readonly InsightRange[] = [
  { id: '15', label: 'Last 15', games: 15 },
  { id: '30', label: 'Last 30', games: 30 },
  { id: '60', label: 'Last 60', games: 60 },
  { id: '3m', label: '3 months', days: 91 },
  { id: '6m', label: '6 months', days: 183 },
  { id: '1y', label: '1 year', days: 365 },
];

export const DEFAULT_RANGE: RangeId = '30';

/** Most games a time range returns. Lichess serves about 20 a second to anonymous callers, so it gets fewer. */
export const MAX_RANGE_GAMES = { chesscom: 500, lichess: 300 } as const;
/** Newest games in a time range that are sent with their moves, so they can be graded. */
export const GRADED_PER_RANGE = 30;
export const MAX_GRADED = 60;

export const rangeById = (id: unknown): InsightRange | undefined => RANGES.find((r) => r.id === id);
export const isTimeRange = (range: InsightRange) => range.days !== undefined;

/** The earliest moment a time range reaches back to, as epoch milliseconds. */
export function rangeStart(range: InsightRange, now: number = Date.now()): number | undefined {
  return range.days === undefined ? undefined : now - range.days * 86_400_000;
}

/** "Mar 2026" style start month of a Chess.com archive URL (".../games/2026/03"), or null. */
export function archiveMonth(url: string): { year: number; month: number } | null {
  const match = /\/(\d{4})\/(\d{2})\/?$/.exec(url);
  return match ? { year: Number(match[1]), month: Number(match[2]) } : null;
}

/** Whether a monthly archive ends before `since`, so none of its games can qualify. */
export function archiveEndsBefore(url: string, since: number): boolean {
  const m = archiveMonth(url);
  if (!m) return false;
  // The first instant after that month is the start of the next one (UTC).
  return Date.UTC(m.year, m.month, 1) <= since;
}
