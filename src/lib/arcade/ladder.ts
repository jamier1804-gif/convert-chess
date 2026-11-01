// The Arcade ladder: every mode is played at a level (1000 → 2000+, the
// rating test's tiers), and clearing a level unlocks the next. It gives
// endless modes a goal, and Premium a natural moment: levels above
// FREE_LADDER_TOP are Premium.
//
// Progress is a small JSON blob in localStorage (`arcade-ladder`), synced
// across devices with the other arcade stats (see progressSync.ts). Clears
// are self-reported by the browser, like every arcade score, so they never
// feed the server-graded Endgame Elo.

import type { GameKey } from '$lib/data/skills';

export const LADDER_LEVELS = [1000, 1200, 1400, 1600, 1800, 2000] as const;
export type LadderLevel = (typeof LADDER_LEVELS)[number];

/** The highest level a free player can play. */
export const FREE_LADDER_TOP: LadderLevel = 1400;

export const LADDER_KEY = 'arcade-ladder';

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
  'safe-or-blunder': { rounds: 10, need: 8, goal: 'Get 8 of 10 fully right' },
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

/** mode → level → when it was first cleared. */
export type LadderProgress = Partial<Record<LadderMode, Record<string, string>>>;

export function readLadder(): LadderProgress {
  try {
    const raw = localStorage.getItem(LADDER_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLadder(progress: LadderProgress): void {
  try { localStorage.setItem(LADDER_KEY, JSON.stringify(progress)); } catch { /* storage unavailable */ }
  import('$lib/stores/progressSync').then(({ pushProgress }) => pushProgress()).catch(() => { /* synced next time */ });
}

export const isCleared = (progress: LadderProgress, mode: LadderMode, level: LadderLevel) => !!progress[mode]?.[String(level)];

/**
 * The level a player's rating test places them at: the highest ladder level
 * at or below their endgame Elo. They can start there instead of grinding
 * up from 1000. Below 1000 (or untested) it's 1000.
 */
export function placementLevel(elo: number | null | undefined): LadderLevel {
  if (!elo) return LADDER_LEVELS[0];
  return [...LADDER_LEVELS].reverse().find((level) => level <= elo) ?? LADDER_LEVELS[0];
}

/** Open to play (Premium aside): the first level, the placement level and below, or the one after a cleared level. */
export function isUnlocked(progress: LadderProgress, mode: LadderMode, level: LadderLevel, placement: LadderLevel = LADDER_LEVELS[0]): boolean {
  const index = LADDER_LEVELS.indexOf(level);
  return index === 0 || level <= placement || isCleared(progress, mode, LADDER_LEVELS[index - 1]);
}

/** The level to play next: the lowest unlocked level not yet cleared (the top once everything is). */
export function currentLevel(progress: LadderProgress, mode: LadderMode, placement: LadderLevel = LADDER_LEVELS[0]): LadderLevel {
  return LADDER_LEVELS.find((level) => level >= placement && !isCleared(progress, mode, level))
    ?? LADDER_LEVELS.find((level) => !isCleared(progress, mode, level))
    ?? LADDER_LEVELS[LADDER_LEVELS.length - 1];
}

/** The level after this one, if any. */
export function nextLevel(level: LadderLevel): LadderLevel | null {
  return LADDER_LEVELS[LADDER_LEVELS.indexOf(level) + 1] ?? null;
}

/**
 * The level a run should be played at: `requested` (from `?level=`) when the
 * player may play it, else their current level.
 */
export function resolveLevel(
  requested: string | null,
  progress: LadderProgress,
  mode: LadderMode,
  placement: LadderLevel,
  premium: boolean,
): LadderLevel {
  const asked = Number(requested);
  if (isLadderLevel(asked) && isUnlocked(progress, mode, asked, placement) && (premium || !requiresPremium(asked))) return asked;
  const current = currentLevel(progress, mode, placement);
  return premium || !requiresPremium(current) ? current : FREE_LADDER_TOP;
}

export interface LadderVerdict {
  mode: LadderMode;
  level: LadderLevel;
  correct: number;
  rule: ClearRule;
  cleared: boolean;
  /** Cleared on this run for the first time. */
  firstClear: boolean;
  next: LadderLevel | null;
}

/** Score a finished ladder run and, if it cleared the level, save that. */
export function recordLadderRun(mode: LadderMode, level: LadderLevel, correct: number, progress: LadderProgress = readLadder()): LadderVerdict {
  const rule = CLEAR_RULES[mode];
  const cleared = correct >= rule.need;
  const firstClear = cleared && !isCleared(progress, mode, level);
  if (firstClear) {
    writeLadder({ ...progress, [mode]: { ...progress[mode], [String(level)]: new Date().toISOString() } });
  }
  return { mode, level, correct, rule, cleared, firstClear, next: nextLevel(level) };
}
