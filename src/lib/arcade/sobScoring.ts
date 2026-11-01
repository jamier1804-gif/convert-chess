// Safe or Blunder's scoring rules, shared by the page and the server-side
// run verifier ($lib/server/arcade/verifyRun.ts) so the leaderboard score is
// computed by exactly the rules the player saw.

import { Chess } from 'chess.js';

export const SOB_RUN_POSITIONS = 10;
export const QUESTION_TIME = 20; // seconds to make the call (15 was too tight for an endgame)
// Pool was regenerated at 1200–2200 (scripts/generate_safe_or_blunder.py,
// 1500 blunder + 800 safe, median ~1661). 1150 sits just under the floor so
// the in-run ramp spans the full new range while excluding nothing meaningful.
export const DIFFICULTY_FLOOR = 1150;

/**
 * Each Arcade ladder level's difficulty band: the pool (1150–2200) split
 * into six roughly equal slices, easiest at 1000.
 */
const SOB_LEVEL_BANDS: Record<number, { min: number; max: number }> = {
  1000: { min: DIFFICULTY_FLOOR, max: 1350 },
  1200: { min: 1350, max: 1500 },
  1400: { min: 1500, max: 1650 },
  1600: { min: 1650, max: 1800 },
  1800: { min: 1800, max: 1950 },
  2000: { min: 1950, max: 10_000 },
};

export const sobLevelBand = (level: number) => SOB_LEVEL_BANDS[level] ?? SOB_LEVEL_BANDS[1000];
// The call alone (safe or blunder) only proves you sensed something was
// off, not that you saw why — so it's worth little. Actually punishing the
// blunder is worth much more, scaled by the same streak multiplier as the
// call, so the score mostly reflects "found the refutation," not "guessed
// right." A pure coin-flipper's lucky "safe" calls stay cheap either way.
export const BASE_POINTS = 2; // per correct call
export const SPEED_MAX = 3; // bonus for an instant answer
export const REFUTATION_BASE = 15; // nailing the refutation first try, before streak mult
// The drill's own difficulty rating (same field the pool is filtered/
// ramped by, see DIFFICULTY_FLOOR above) used to scale the whole round's
// points — otherwise an easy 1200-rated drill and a brutal 2200-rated one
// paid identically, so two equally-skilled players could land on very
// different leaderboard scores purely off which drills they happened to
// draw. Modest range (0.8x-1.25x) on purpose: it rewards difficulty
// without swamping the streak/speed mechanics that already carry the game.
const DIFFICULTY_RATING_MIN = DIFFICULTY_FLOOR;
const DIFFICULTY_RATING_MAX = 2200; // observed pool ceiling, see the note above
const DIFFICULTY_SCORE_MIN = 0.8;
const DIFFICULTY_SCORE_MAX = 1.25;
// Cap how much of a forcing line the player must play. Hard puzzles can have
// very long continuations (up to ~9 of the player's moves); the punishment is
// established in the first few, and grinding out a 9-move mop-up (one slip =
// fail) feels miserable. 4 covers ~99% of lines untouched.
const MAX_REFUTATION_USER_MOVES = 4;

export function difficultyFactor(rating: number): number {
  const norm = Math.max(0, Math.min(1, (rating - DIFFICULTY_RATING_MIN) / (DIFFICULTY_RATING_MAX - DIFFICULTY_RATING_MIN)));
  return DIFFICULTY_SCORE_MIN + norm * (DIFFICULTY_SCORE_MAX - DIFFICULTY_SCORE_MIN);
}

/** Combo multiplier grows every 3 correct in a row (x1 → x5). */
export function comboMultiplier(streak: number): number {
  return streak >= 1 ? Math.min(5, 1 + Math.floor((streak - 1) / 3)) : 1;
}

/** Points for a solved drill, at the streak it was solved on (already counting it). */
export function solvePoints(streak: number, timeLeft: number, difficulty: number): number {
  const speedBonus = Math.round((Math.max(0, Math.min(QUESTION_TIME, timeLeft)) / QUESTION_TIME) * SPEED_MAX);
  return Math.round((BASE_POINTS + speedBonus) * comboMultiplier(streak) * difficultyFactor(difficulty));
}

/** Extra points for playing out a blunder's whole refutation. */
export function refutationPoints(streak: number, difficulty: number): number {
  return Math.round(REFUTATION_BASE * comboMultiplier(streak) * difficultyFactor(difficulty ?? DIFFICULTY_RATING_MIN));
}

export interface RefutationPly { uci: string; san: string; isUser: boolean }

export interface SobLineSource {
  fen: string;
  proposed_move_uci: string;
  refutation_move_uci: string | null;
  continuation_moves_uci: string | null;
}

/**
 * The line the player has to play after correctly calling a blunder: the
 * blunder is played, then the player's moves (even plies) and the forced
 * replies (odd plies), trimmed so it ends on one of the player's moves.
 * Returns null when the blunder itself can't be played (the call then
 * scores on its own).
 */
export function buildRefutationLine(drill: SobLineSource): RefutationPly[] | null {
  const chess = new Chess(drill.fen);
  try {
    const bl: { from: string; to: string; promotion?: string } = { from: drill.proposed_move_uci.slice(0, 2), to: drill.proposed_move_uci.slice(2, 4) };
    if (drill.proposed_move_uci.length > 4) bl.promotion = drill.proposed_move_uci[4];
    if (!chess.move(bl)) return null;
  } catch {
    return null;
  }

  let uciList: string[] = [];
  try { uciList = drill.continuation_moves_uci ? JSON.parse(drill.continuation_moves_uci) : []; } catch { uciList = []; }
  if (!uciList.length && drill.refutation_move_uci) uciList = [drill.refutation_move_uci];

  const line: RefutationPly[] = [];
  for (let i = 0; i < uciList.length; i++) {
    const uci = uciList[i];
    const args: { from: string; to: string; promotion?: string } = { from: uci.slice(0, 2), to: uci.slice(2, 4) };
    if (uci.length > 4) args.promotion = uci[4];
    let mv;
    try { mv = chess.move(args); } catch { mv = null; }
    if (!mv) break;
    line.push({ uci, san: mv.san, isUser: i % 2 === 0 });
  }
  const maxPlies = MAX_REFUTATION_USER_MOVES * 2 - 1;
  const trimmed = line.length > maxPlies ? line.slice(0, maxPlies) : line;
  while (trimmed.length && !trimmed[trimmed.length - 1].isUser) trimmed.pop();
  return trimmed;
}
