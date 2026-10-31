import { Chess } from 'chess.js';
import puzzles from './ratingPuzzles.json';
import type { PracticePositionRow } from './practicePositions';
import { lookupPracticeTablebase } from './practiceTablebase';
import { clampElo, humanMoveProbabilities } from './maia';
import { goalFor, isPracticeThemeId } from '$lib/practice/themes';
import { meetsGoal, type PracticeGoal } from '$lib/practice/finish';
import { outcomeForMoveMaker, outcomeRank } from '$lib/practice/tablebase';
import type { TablebaseLookup } from '$lib/practice/turn';
import type { RoundFormat } from '$lib/journey/rating';

// The rating test's quick rounds (see RoundFormat). Puzzles come from
// ratingPuzzles.json, built offline from the tablebase by
// scripts/build-rating-puzzles.mjs; it holds the answers, so it stays on the
// server. Safe-or-blunder moves are chosen when the round is dealt.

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

export const puzzleFor = (positionId: string): RatingPuzzle | null => PUZZLES[positionId] ?? null;

export const goalOf = (row: PracticePositionRow): PracticeGoal =>
  isPracticeThemeId(row.theme) ? goalFor(row.theme, row.expected_result) : row.expected_result;

/** Can this position be dealt as this kind of round? */
export function supportsFormat(row: PracticePositionRow, format: RoundFormat): boolean {
  if (format === 'puzzle') return !!puzzleFor(row.id);
  // A quick convert proves nothing in the mate themes: three safe moves never lose a queen's win.
  if (format === 'convert') return row.expected_result === 'win' && goalOf(row) !== 'mate';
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
  const pool = (blunders.length && (!safe.length || random() < 0.5)) ? blunders : safe;
  if (!pool.length) throw new Error('judge_unavailable');
  const likeliest = human ? [...pool].sort((a, b) => (human.get(b) ?? 0) - (human.get(a) ?? 0))[0] : null;
  return { fen, setupUci, move: likeliest ?? pool[Math.floor(random() * pool.length)] };
}
