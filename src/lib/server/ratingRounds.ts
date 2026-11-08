import { Chess } from 'chess.js';
import puzzles from './ratingPuzzles.json';
import convertRounds from './ratingConvert.json';
import tacticRounds from './ratingTactics.json';
import type { PracticePositionRow } from './practicePositions';
import { lookupPracticeTablebase } from './practiceTablebase';
import { clampElo, humanMoveProbabilities } from './maia';
import { goalFor, isPracticeThemeId } from '$lib/practice/themes';
import { meetsGoal, type PracticeGoal } from '$lib/practice/finish';
import { outcomeForMoveMaker, outcomeRank } from '$lib/practice/tablebase';
import type { TablebaseLookup } from '$lib/practice/turn';
import type { RoundFormat } from '$lib/journey/rating';

// The rating test's quick rounds (see RoundFormat). Puzzles and convert
// rounds come from ratingPuzzles.json and ratingConvert.json, built offline
// from the tablebase and Maia by scripts/build-rating-rounds.ts; they hold
// the answers, so they stay on the server. Safe-or-blunder moves are chosen
// when the round is dealt.

export interface RatingPuzzle {
  /** The learner to move. */
  fen: string;
  /** The opponent's move into `fen`, played on the board first. */
  setup: { fen: string; uci: string } | null;
  /** The only moves that keep the result (or, in the mate themes, that mate). */
  answers: string[];
  kind: 'only-move' | 'mate-in-1';
}

const PUZZLES = puzzles as Record<string, RatingPuzzle>;
const CONVERT = convertRounds as Record<string, { moves: number }>;

/**
 * A tactics puzzle the rating test can deal, built offline from the Lichess
 * puzzle database by scripts/build-rating-tactics.mjs. It holds the answer, so
 * like the endgame rounds it stays on the server.
 */
export interface RatingTactic {
  /** The learner to move. */
  fen: string;
  /** The opponent's move into `fen`, played on the board first. */
  setup: { fen: string; uci: string };
  /** The key move. */
  answers: string[];
  /** Its Lichess puzzle rating. */
  rating: number;
}

const TACTICS = tacticRounds as Record<string, RatingTactic>;
export const TACTIC_PREFIX = 'tactic:';
export const isTacticId = (id: string) => id.startsWith(TACTIC_PREFIX);
export const tacticFor = (id: string): RatingTactic | null => TACTICS[id] ?? null;

/**
 * A tactics puzzle near `target` difficulty that this test has not dealt, and
 * preferably one the player has not seen recently: one of the few nearest
 * by rating, at random, so the same target does not always give the same puzzle.
 */
export function pickTactic(
  target: number,
  exclude: ReadonlySet<string>,
  recent: ReadonlySet<string>,
  random: () => number = Math.random,
): { id: string; tactic: RatingTactic } | null {
  const fresh = Object.entries(TACTICS).filter(([id]) => !exclude.has(id));
  const pool = fresh.filter(([id]) => !recent.has(id));
  const from = (pool.length ? pool : fresh).sort(([, a], [, b]) => Math.abs(a.rating - target) - Math.abs(b.rating - target));
  const nearest = from.slice(0, 6);
  const chosen = nearest[Math.floor(random() * nearest.length)];
  return chosen ? { id: chosen[0], tactic: chosen[1] } : null;
}

export const puzzleFor = (positionId: string): RatingPuzzle | null => {
  const endgame = PUZZLES[positionId];
  if (endgame) return endgame;
  const tactic = tacticFor(positionId);
  return tactic ? { fen: tactic.fen, setup: tactic.setup, answers: tactic.answers, kind: 'only-move' } : null;
};

/** The convert rounds' positions with the learner moves best play needs to finish each (the Daily Endgame deals from these). */
export const convertPositions = (): { id: string; moves: number }[] =>
  Object.entries(CONVERT).map(([id, entry]) => ({ id, moves: entry.moves }));

export const goalOf = (row: PracticePositionRow): PracticeGoal =>
  isPracticeThemeId(row.theme) ? goalFor(row.theme, row.expected_result) : row.expected_result;

/** Can this position be dealt as this kind of round? */
export function supportsFormat(row: PracticePositionRow, format: RoundFormat): boolean {
  if (format === 'puzzle') return !!puzzleFor(row.id);
  // Played to the finish, so only wins that best play finishes in a few moves.
  if (format === 'convert') return row.id in CONVERT;
  if (format === 'hold') return row.expected_result === 'draw';
  return true;
}

/** Does this move (from a tablebase lookup of `fen`) keep the goal? A stalemate never keeps a win. */
export function keepsGoal(fen: string, uci: string, category: string, goal: PracticeGoal): boolean {
  const outcome = outcomeForMoveMaker(category);
  if (!outcome || !meetsGoal(goal, outcome)) return false;
  if (goal === 'draw') return true;
  const game = new Chess(fen);
  game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  return !game.isStalemate();
}

/** The opponent's best reply: its best result, resisting longest. */
function opponentBest(lookup: TablebaseLookup): string | null {
  const ranked = lookup.moves.flatMap((move) => {
    const outcome = outcomeForMoveMaker(move.category);
    return outcome ? [{ move, rank: outcomeRank(outcome) }] : [];
  });
  const best = Math.max(...ranked.map((entry) => entry.rank));
  return ranked.filter((entry) => entry.rank === best)
    .sort((a, b) => Math.abs(b.move.dtz ?? 0) - Math.abs(a.move.dtz ?? 0))[0]?.move.uci ?? null;
}

/** How often a safe-or-blunder round asks about a blunder. */
const BLUNDER_SHARE = 0.6;

export interface JudgeRound {
  /** The learner to move. */
  fen: string;
  /** The opponent's move into `fen`, when the stored position had them to move. */
  setupUci: string | null;
  /** The arrowed move to call safe or a blunder. */
  move: string;
}

/**
 * Deal a safe-or-blunder round: the position with the learner to move and
 * one of their moves, a coin flip between one that keeps the result and one
 * that throws it away. Both are the move a player at the round's level would
 * most likely play (Maia), so a blunder is a tempting one, not a hung queen.
 */
export async function judgeRound(row: PracticePositionRow, eloForMaia: number, random: () => number = Math.random): Promise<JudgeRound> {
  const learner = row.side_to_play === 'white' ? 'w' : 'b';
  let fen = row.fen;
  let setupUci: string | null = null;
  if (new Chess(fen).turn() !== learner) {
    setupUci = opponentBest(await lookupPracticeTablebase(fen));
    if (!setupUci) throw new Error('judge_unavailable');
    const game = new Chess(fen);
    game.move({ from: setupUci.slice(0, 2), to: setupUci.slice(2, 4), promotion: setupUci[4] });
    fen = game.fen();
  }
  const goal = goalOf(row);
  const [lookup, human] = await Promise.all([
    lookupPracticeTablebase(fen),
    humanMoveProbabilities(fen, clampElo(eloForMaia)).catch(() => null),
  ]);
  const safe: string[] = [];
  const blunders: string[] = [];
  for (const move of lookup.moves) (keepsGoal(fen, move.uci, move.category, goal) ? safe : blunders).push(move.uci);
  // Blunders are the more useful question, as in the Arcade's Safe or Blunder.
  const pool = (blunders.length && (!safe.length || random() < BLUNDER_SHARE)) ? blunders : safe;
  if (!pool.length) throw new Error('judge_unavailable');
  const likeliest = human ? [...pool].sort((a, b) => (human.get(b) ?? 0) - (human.get(a) ?? 0))[0] : null;
  return { fen, setupUci, move: likeliest ?? pool[Math.floor(random() * pool.length)] };
}
