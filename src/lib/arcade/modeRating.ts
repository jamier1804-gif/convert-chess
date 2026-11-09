// A rating for each practice mode: one number that goes up and down with every run, kept for good. It replaces the old
// level ladder (clear 1000, then 1200, then 1400...). The levels are still how positions are graded for difficulty, but
// nobody climbs them: a run is dealt from the band nearest the player's rating, and the result moves the rating.
//
// A run is several rounds at one level, so one run is one rating update: the score is compared with what a player of that
// rating would be expected to score against positions of that level (an Elo expectation), and the rating moves by the
// difference. The first ten runs move it faster, so it finds the right place quickly. Ratings are self-reported by the
// browser like every arcade score; they never feed the server-graded endgame Elo.

import { LADDER_LEVELS, FREE_LADDER_TOP, type LadderLevel } from './ladder';

export const RATED_MODES = ['safe-or-blunder', 'maia', 'convert-it', 'countdown', 'hold-the-draw'] as const;
export type RatedMode = (typeof RATED_MODES)[number];

export const MODE_LABEL: Record<RatedMode, string> = {
  'safe-or-blunder': 'Safe or Blunder',
  maia: 'Play Maia',
  'convert-it': 'Convert It',
  countdown: 'Puzzle Rush',
  'hold-the-draw': 'Hold the Draw',
};

export const isRatedMode = (value: string): value is RatedMode => (RATED_MODES as readonly string[]).includes(value);

export const RATINGS_KEY = 'arcade-ratings';
export const START_RATING = 1000;
const MIN_RATING = 400;
const MAX_RATING = 3000;
/** Points kept per mode: enough for a long graph, small enough to sync. */
export const MAX_POINTS = 300;
/** Runs before the rating settles down. */
export const PROVISIONAL_RUNS = 10;
const K_PROVISIONAL = 40;
const K_SETTLED = 24;

export interface RatingPoint {
  /** When (ISO). */
  t: string;
  /** The rating after this run. */
  r: number;
  /** How much this run moved it. */
  d: number;
}

export type ModeRatings = Partial<Record<RatedMode, { points: RatingPoint[] }>>;

export interface RatingChange {
  mode: RatedMode;
  before: number;
  after: number;
  change: number;
  /** One of the first runs, so it moved faster. */
  provisional: boolean;
  /** Runs counted, including this one. */
  runs: number;
}

const clamp = (value: number) => Math.round(Math.min(MAX_RATING, Math.max(MIN_RATING, value)));

/** What a rating is expected to score against an opponent or position of `difficulty`, 0 to 1. */
export const expectedScore = (rating: number, difficulty: number) => 1 / (1 + 10 ** ((difficulty - rating) / 400));

/** How hard a level's positions are, as a rating: a level is a 200-point band, so its middle. The top level is "2000+". */
export const levelDifficulty = (level: LadderLevel) => (level >= 2000 ? 2150 : level + 100);

/** The level a run is dealt from for this rating: the band whose middle is nearest, and never above the free cap without Premium. */
export function levelForRating(rating: number, premium: boolean): LadderLevel {
  let best: LadderLevel = LADDER_LEVELS[0];
  for (const level of LADDER_LEVELS) {
    if (Math.abs(levelDifficulty(level) - rating) < Math.abs(levelDifficulty(best) - rating)) best = level;
  }
  return premium || best <= FREE_LADDER_TOP ? best : FREE_LADDER_TOP;
}

export function readRatings(): ModeRatings {
  try {
    const parsed = JSON.parse(localStorage.getItem(RATINGS_KEY) ?? 'null');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeRatings(ratings: ModeRatings): void {
  try { localStorage.setItem(RATINGS_KEY, JSON.stringify(ratings)); } catch { /* storage unavailable */ }
  import('$lib/stores/progressSync').then(({ pushProgress }) => pushProgress()).catch(() => { /* synced next time */ });
}

/** The mode's rating now, or `seed` before its first run. */
export function ratingOf(ratings: ModeRatings, mode: RatedMode, seed: number = START_RATING): number {
  const points = ratings[mode]?.points;
  return points?.length ? points[points.length - 1].r : seed;
}

export const runsOf = (ratings: ModeRatings, mode: RatedMode) => ratings[mode]?.points.length ?? 0;

/** A new player starts near where their rating test put them, so the first runs are not wasted climbing from 1000. */
export function seedRating(estimate: number | null | undefined): number {
  return estimate && Number.isFinite(estimate) ? clamp(Math.min(1800, Math.max(START_RATING, estimate))) : START_RATING;
}

/** How far one run moves the rating: `correct` of `rounds`, against positions of `difficulty`. */
export function runDelta(rating: number, difficulty: number, correct: number, rounds: number, provisional: boolean): number {
  if (rounds <= 0) return 0;
  const score = Math.min(1, Math.max(0, correct / rounds));
  return Math.round((provisional ? K_PROVISIONAL : K_SETTLED) * (score - expectedScore(rating, difficulty)));
}

function push(ratings: ModeRatings, mode: RatedMode, point: RatingPoint): ModeRatings {
  const points = [...(ratings[mode]?.points ?? []), point].slice(-MAX_POINTS);
  return { ...ratings, [mode]: { points } };
}

function change(mode: RatedMode, before: number, after: number, runs: number, provisional: boolean): RatingChange {
  return { mode, before, after, change: after - before, provisional, runs };
}

/** Score a finished run: `correct` of `rounds` against positions from `level`. Saves the new rating and returns what changed. */
export function recordRatedRun(
  mode: RatedMode, level: LadderLevel, correct: number, rounds: number,
  seed: number = START_RATING, ratings: ModeRatings = readRatings(), now: Date = new Date(),
): RatingChange {
  const before = ratingOf(ratings, mode, seed);
  const runs = runsOf(ratings, mode) + 1;
  const provisional = runs <= PROVISIONAL_RUNS;
  const after = clamp(before + runDelta(before, levelDifficulty(level), correct, rounds, provisional));
  writeRatings(push(ratings, mode, { t: now.toISOString(), r: after, d: after - before }));
  return change(mode, before, after, runs, provisional);
}

/** `result` is 1 for a win, 0.5 for a draw, 0 for a loss, against Maia playing at `maiaElo`. */
export function recordMaiaGame(
  maiaElo: number, result: 0 | 0.5 | 1,
  seed: number = START_RATING, ratings: ModeRatings = readRatings(), now: Date = new Date(),
): RatingChange {
  const before = ratingOf(ratings, 'maia', seed);
  const runs = runsOf(ratings, 'maia') + 1;
  const provisional = runs <= PROVISIONAL_RUNS;
  const after = clamp(before + Math.round((provisional ? K_PROVISIONAL : K_SETTLED) * (result - expectedScore(before, maiaElo))));
  writeRatings(push(ratings, 'maia', { t: now.toISOString(), r: after, d: after - before }));
  return change('maia', before, after, runs, provisional);
}

/** Two devices' histories joined: every point once, oldest first, the latest kept. */
export function mergeModeRatings(local: ModeRatings | null | undefined, server: ModeRatings | null | undefined): ModeRatings {
  const out: ModeRatings = {};
  for (const mode of RATED_MODES) {
    const byTime = new Map<string, RatingPoint>();
    for (const source of [local, server]) {
      for (const p of source?.[mode]?.points ?? []) {
        if (p && typeof p.t === 'string' && Number.isFinite(p.r) && Number.isFinite(p.d)) byTime.set(p.t, { t: p.t, r: p.r, d: p.d });
      }
    }
    if (byTime.size) out[mode] = { points: [...byTime.values()].sort((a, b) => a.t.localeCompare(b.t)).slice(-MAX_POINTS) };
  }
  return out;
}
