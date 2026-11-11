// The difficulty levels of the practice modes (1000 → 2000+, the rating test's tiers). A level is a band of positions, graded
// by difficulty. Nobody climbs them any more: each mode has a rating (modeRating.ts), a run is dealt from the band nearest
// that rating, and a finished run moves the rating. Levels above FREE_LADDER_TOP are still Premium positions.

import type { GameKey } from '$lib/data/skills';
import { latestEstimate } from '$lib/journey/estimateStore';
import { readPlayerRating, recordRatedRun, seedRating, type RatingChange } from './modeRating';

export const LADDER_LEVELS = [1000, 1200, 1400, 1600, 1800, 2000] as const;
export type LadderLevel = (typeof LADDER_LEVELS)[number];

/** The highest level a free player can play. */
export const FREE_LADDER_TOP: LadderLevel = 1400;

export type LadderMode = 'mate-rush' | 'countdown' | 'convert-it' | 'safe-or-blunder' | 'hold-the-draw';

export interface ClearRule {
  /** Rounds (or puzzles) in a ladder run. */
  rounds: number;
  /** How many of them clear the level. */
  need: number;
  /** The goal, as the player reads it. */
  goal: string;
}

export const CLEAR_RULES: Record<LadderMode, ClearRule> = {
  'mate-rush': { rounds: 5, need: 5, goal: 'Mate all 5 kings' },
  countdown: { rounds: 10, need: 10, goal: 'Solve 10 puzzles before the clock runs out' },
  'convert-it': { rounds: 3, need: 3, goal: 'Convert all 3 positions' },
  'safe-or-blunder': { rounds: 5, need: 4, goal: 'Get 4 of 5 fully right' },
  'hold-the-draw': { rounds: 3, need: 3, goal: 'Hold all 3 draws' },
};

/** Where each mode is played; a ladder run adds `level=`. */
export const LADDER_ROUTES: Record<LadderMode, string> = {
  'mate-rush': '/mate-rush',
  countdown: '/endgame-rush/mixed?time=120',
  'convert-it': '/convert-it',
  'safe-or-blunder': '/safe-or-blunder',
  'hold-the-draw': '/hold-the-draw',
};

/**
 * Endgame Puzzle Rush: each level's band of Lichess puzzle ratings (the
 * pool runs 800–2400, about 250 puzzles per 200 points).
 */
export function rushRatingBand(level: LadderLevel): { min: number; max: number } {
  const bands: Record<LadderLevel, { min: number; max: number }> = {
    1000: { min: 0, max: 1100 },
    1200: { min: 1100, max: 1300 },
    1400: { min: 1300, max: 1500 },
    1600: { min: 1500, max: 1700 },
    1800: { min: 1700, max: 1900 },
    2000: { min: 1900, max: 10_000 },
  };
  return bands[level];
}

export const isLadderMode = (key: GameKey | string): key is LadderMode => key in CLEAR_RULES;

/** "1400", or "2000+" at the top. */
export const ladderLabel = (level: number) => (level >= 2000 ? '2000+' : String(level));

export const isLadderLevel = (value: number): value is LadderLevel => (LADDER_LEVELS as readonly number[]).includes(value);

export const requiresPremium = (level: LadderLevel) => level > FREE_LADDER_TOP;

export function ladderHref(mode: LadderMode, level: LadderLevel): string {
  const route = LADDER_ROUTES[mode];
  return `${route}${route.includes('?') ? '&' : '?'}level=${level}`;
}

export interface LadderVerdict {
  mode: LadderMode;
  level: LadderLevel;
  correct: number;
  rule: ClearRule;
  /** The run met the mode's goal for its level. */
  cleared: boolean;
  /** What the run did to the mode's rating; null for a mode that has none. */
  rating: RatingChange | null;
}

/** Score a finished run: the rating moves, and the verdict says by how much. */
export function recordLadderRun(mode: LadderMode, level: LadderLevel, correct: number): LadderVerdict {
  const rule = CLEAR_RULES[mode];
  const rated = mode === 'mate-rush' ? null : mode;
  const rating = rated ? recordRatedRun(rated, level, correct, rule.rounds, seedRating(readPlayerRating() ?? latestEstimate())) : null;
  return { mode, level, correct, rule, cleared: correct >= rule.need, rating };
}
