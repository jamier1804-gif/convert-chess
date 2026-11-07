// Easy-start adaptive practice for one concept at a time.
//
// A set is every position the mode already had for that concept. Nothing is
// dropped to manufacture a shorter set, and nothing is repeated to pad a
// short set out to 30. Mastery sets that are 30 stay 30. Course pools that
// are shorter or longer stay that length (Convert It themes are 21–60,
// Hold the Draw 21–60, Safe or Blunder 12–118, Puzzles 6–41, and several
// Mastery sets are under 30: square 12, queen/rook/ladder mate 8, and so on).
//
// Difficulty, lower = easier. Only signals that already vary inside one
// concept are used. Eval magnitude is not a difficulty:
//
// - Hold the Draw: how many tablebase moves keep the draw (`saving_moves`).
//   More holding moves = a wider draw = easier. The stored `difficulty` is
//   0.5 on every course position, `min_accurate_moves` is 6 on every one,
//   and both evals are 0. None of those rank anything.
// - Puzzles: how many moves the player has to find (`steps.length`). This is
//   the length of the checked line, not a rating and not an eval. A short
//   line can still be a hard move; it is only "less to do".
// - Convert It, Safe or Blunder, and Mastery: offline Stockfish scores in
//   practice-difficulty-index.json (see difficultyScore.ts). No local Syzygy
//   tables are installed, so those scores are not DTZ and not tablebase DTM.
//   A position with no stored score shares one unscored bucket and keeps its
//   incoming order. That bucket is not a measured rank.
//
// No per-position solve history is stored here, and none is invented. A
// later blend could use solve rates once enough exist.
//
// Play:
// - The first three serves are the easiest available (the whole set, when
//   it is shorter than three). They are the easiest rows that exist, not
//   positions chosen because the eval says they are winning.
// - Two misses in a row move the next serve to an easier position that has
//   not been shown yet. The miss itself is not repeated next.
// - Three corrects in a row step one difficulty bucket harder.
// - A correct resets the miss streak. A miss resets the correct streak.
//   Using a streak also resets it, so the next step needs a fresh streak.
// - Bounds: no easier unseen means stay on the easiest still unseen; no
//   harder bucket means stay. Stepping up does not delete the easier rows
//   it passed: when the current bucket is empty they are served before the
//   set can end. Convert It, Hold the Draw, Puzzles, and Safe or Blunder
//   already put a miss at the back of the queue; that miss now waits behind
//   every position not yet shown, and it is not served twice in a row.
//   Mastery still shows each position once per run. A miss stays unsolved
//   and comes back on the next visit, not as a duplicate inside the run.
// - Reloading starts a new sitting on whatever is still unsolved, easiest
//   first. Solved ids stay solved. Streaks are not stored: a reload does
//   not repeat a solve or skip an unsolved position.

import { convertItDifficulty, masteryDifficulty, safeOrBlunderDifficulty } from './practiceDifficulty';

export const OPENING_EASIEST = 3;
export const MISSES_FOR_EASIER = 2;
export const CORRECTS_FOR_STEP = 3;

export interface PracticeItem {
  id: string;
  difficulty: number;
}

interface Slot {
  id: string;
  difficulty: number;
  bucket: number;
  index: number;
}

export interface PracticeRun {
  buckets: string[][];
  retry: string[];
  target: number;
  served: number;
  correctStreak: number;
  missStreak: number;
  /** Misses return after unseen positions. Mastery and Safe or Blunder do not. */
  retryMisses: boolean;
  ids: string[];
}

export interface PracticeMode {
  id: 'mastery' | 'convert-it' | 'hold-the-draw' | 'safe-or-blunder' | 'puzzles';
  /** Human-readable description of the signal. `null` means there isn't one. */
  signal: string | null;
  retryMisses: boolean;
  difficulty: (item: Record<string, unknown>) => number;
}

/** Hold the Draw: wider tablebase draw (more saving moves) is easier. */
export function holdDrawDifficulty(item: { saving_moves?: readonly string[] | null }): number {
  const width = item.saving_moves?.length ?? 0;
  return width > 0 ? -width : 0;
}

/** Puzzles: shorter checked line first. Not a rating. */
export function puzzleLineDifficulty(item: { steps?: readonly unknown[] | null }): number {
  return item.steps?.length ?? 0;
}

/**
 * No within-concept signal. The returned 0 keeps the incoming order,
 * which is the authored set or the pool file order.
 */
export function unorderedDifficulty(): number {
  return 0;
}

export const PRACTICE_MODES: readonly PracticeMode[] = [
  {
    id: 'mastery',
    signal: 'offline Stockfish band inside the theme (not DTZ, not tablebase DTM)',
    retryMisses: false,
    difficulty: (item) => masteryDifficulty(String(item.id ?? '')),
  },
  {
    id: 'convert-it',
    signal: 'offline Stockfish band inside the theme (not DTZ, not tablebase DTM)',
    retryMisses: true,
    difficulty: (item) => convertItDifficulty({ id: String(item.id ?? '') }),
  },
  {
    id: 'hold-the-draw',
    signal: 'tablebase saving-move count (more = easier)',
    retryMisses: true,
    difficulty: (item) => holdDrawDifficulty(item as { saving_moves?: string[] }),
  },
  {
    id: 'safe-or-blunder',
    signal: 'offline Stockfish swing and candidate gap (not a solve rate)',
    retryMisses: true,
    difficulty: (item) => safeOrBlunderDifficulty({ id: String(item.id ?? '') }),
  },
  {
    id: 'puzzles',
    signal: 'length of the checked line (shorter = easier; not a rating)',
    retryMisses: true,
    difficulty: (item) => puzzleLineDifficulty(item as { steps?: unknown[] }),
  },
];

function finiteDifficulty(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

function slotsOf(items: readonly PracticeItem[]): Slot[] {
  const seen = new Set<string>();
  const rows: Slot[] = [];
  items.forEach((item, index) => {
    const id = String(item.id);
    if (seen.has(id)) return;
    seen.add(id);
    rows.push({ id, difficulty: finiteDifficulty(item.difficulty), bucket: 0, index });
  });
  rows.sort((a, b) => a.difficulty - b.difficulty || a.index - b.index);
  let bucket = -1;
  let previous: number | null = null;
  for (const row of rows) {
    if (previous === null || row.difficulty !== previous) {
      bucket += 1;
      previous = row.difficulty;
    }
    row.bucket = bucket;
  }
  return rows;
}

function bucketsFrom(rows: readonly Slot[]): string[][] {
  const buckets: string[][] = [];
  for (const row of rows) {
    (buckets[row.bucket] ??= []).push(row.id);
  }
  return buckets;
}

/** One concept's still-unsolved rows, in the pool's own order. */
export function unsolvedForConcept<T extends { id: string | number; theme?: string | null }>(
  entries: readonly T[],
  theme: string,
  solved: ReadonlySet<string>,
): T[] {
  return entries.filter((entry) => entry.theme === theme && !solved.has(String(entry.id)));
}

export function beginPractice(items: readonly PracticeItem[], retryMisses: boolean): PracticeRun {
  const rows = slotsOf(items);
  return {
    buckets: bucketsFrom(rows),
    retry: [],
    target: 0,
    served: 0,
    correctStreak: 0,
    missStreak: 0,
    retryMisses,
    ids: rows.map((row) => row.id),
  };
}

export function practiceFromEntries<T extends { id: string | number }>(
  entries: readonly T[],
  difficulty: (entry: T) => number,
  retryMisses: boolean,
): PracticeRun {
  return beginPractice(entries.map((entry) => ({ id: String(entry.id), difficulty: difficulty(entry) })), retryMisses);
}

function occupied(buckets: readonly string[][]): number[] {
  return buckets.flatMap((bucket, index) => (bucket.length ? [index] : []));
}

function clone(run: PracticeRun): PracticeRun {
  return {
    ...run,
    buckets: run.buckets.map((bucket) => bucket.slice()),
    retry: run.retry.slice(),
    ids: run.ids.slice(),
  };
}

/** How many positions are still queued (unseen plus, where the mode requeues, misses). */
export function remainingCount(run: PracticeRun): number {
  return run.buckets.reduce((sum, bucket) => sum + bucket.length, 0) + run.retry.length;
}

/**
 * The id to serve next, removed from the queue. Null when the set is finished.
 * The first three calls are the easiest still unseen.
 */
export function takeNext(run: PracticeRun): { run: PracticeRun; id: string | null } {
  const next = clone(run);
  const open = occupied(next.buckets);
  if (open.length) {
    if (next.served < OPENING_EASIEST) next.target = open[0];
    else if (!next.buckets[next.target]?.length) {
      const harder = open.find((index) => index > next.target);
      const easier = [...open].reverse().find((index) => index < next.target);
      next.target = harder ?? easier ?? open[0];
    }
    const id = next.buckets[next.target].shift()!;
    next.served += 1;
    return { run: next, id };
  }
  if (next.retry.length) {
    const id = next.retry.shift()!;
    next.served += 1;
    return { run: next, id };
  }
  return { run: next, id: null };
}

/**
 * Record the serve from `takeNext`. A miss is queued behind every unseen
 * position when this run requeues misses. It is not placed next.
 */
/** Remove `id` from the unseen buckets or the retry list and count it as served. */
export function consume(run: PracticeRun, id: string): PracticeRun {
  const next = clone(run);
  let removed = false;
  for (const bucket of next.buckets) {
    const at = bucket.indexOf(id);
    if (at >= 0) {
      bucket.splice(at, 1);
      removed = true;
      break;
    }
  }
  if (!removed) {
    const at = next.retry.indexOf(id);
    if (at >= 0) next.retry.splice(at, 1);
  }
  next.served += 1;
  return next;
}

/** The ids still to serve, in the order `takeNext` would emit with no further results. */
export function plannedIds(run: PracticeRun): string[] {
  const ids: string[] = [];
  let cursor = run;
  for (;;) {
    const taken = takeNext(cursor);
    cursor = taken.run;
    if (!taken.id) return ids;
    ids.push(taken.id);
  }
}

/** Replay results, then list what is left in adaptive order. */
export function orderAfterResults(
  items: readonly { id: string; difficulty: number }[],
  results: readonly { id: string; correct: boolean }[],
  retryMisses: boolean,
): string[] {
  let run = beginPractice(items, retryMisses);
  for (const result of results) {
    run = consume(run, result.id);
    run = noteResult(run, result.id, result.correct);
  }
  return plannedIds(run);
}

export function noteResult(run: PracticeRun, id: string, correct: boolean): PracticeRun {
  const next = clone(run);
  if (correct) {
    next.missStreak = 0;
    next.correctStreak += 1;
    next.retry = next.retry.filter((queued) => queued !== id);
    if (next.served >= OPENING_EASIEST && next.correctStreak >= CORRECTS_FOR_STEP) {
      next.correctStreak = 0;
      const harder = occupied(next.buckets).find((index) => index > next.target);
      if (harder !== undefined) next.target = harder;
    }
    return next;
  }
  next.correctStreak = 0;
  next.missStreak += 1;
  if (next.retryMisses && !next.retry.includes(id) && !next.buckets.some((bucket) => bucket.includes(id))) {
    next.retry.push(id);
  }
  if (next.served >= OPENING_EASIEST && next.missStreak >= MISSES_FOR_EASIER) {
    next.missStreak = 0;
    const open = occupied(next.buckets);
    const easier = [...open].reverse().find((index) => index < next.target);
    if (easier !== undefined) next.target = easier;
    else if (open.length) next.target = open[0];
  }
  return next;
}

/** Serve the whole run. `correct` is consulted with the id just served. */
export function playThrough(
  items: readonly PracticeItem[],
  retryMisses: boolean,
  correct: (id: string, index: number) => boolean,
): string[] {
  let run = beginPractice(items, retryMisses);
  const served: string[] = [];
  const seen = new Map<string, number>();
  // A requeued miss can come around again. Cap the loop so a test that
  // never solves cannot hang: one extra pass over the set is enough.
  const cap = Math.max(items.length * 3, 1);
  while (served.length < cap) {
    const taken = takeNext(run);
    run = taken.run;
    if (!taken.id) break;
    served.push(taken.id);
    const times = (seen.get(taken.id) ?? 0) + 1;
    seen.set(taken.id, times);
    run = noteResult(run, taken.id, correct(taken.id, served.length - 1));
  }
  return served;
}
