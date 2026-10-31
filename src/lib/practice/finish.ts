import { Chess } from 'chess.js';
import type { Outcome, Side } from './tablebase';

/**
 * Finish rules for a practice play-out. Pure: callers pass the tablebase
 * outcome they already fetched plus facts read off the board, and get back
 * whether the attempt continues, passes or fails.
 */

/**
 * `win`: rook endings (promote, mate or win the defender's rook).
 * `mate`: a win that only counts once it is checkmate (the 1000 mates).
 * `promote`: pawn endings, won by promoting (or mating) while still winning.
 * `win-pawn`: queen against pawn, won once their pawn is gone (or by mate).
 */
export type PracticeGoal = 'win' | 'draw' | 'mate' | 'promote' | 'win-pawn';

/** Hard cap on learner moves. Reaching it without passing is a fail. */
export const MOVE_CAP = 40;
/** Draw themes pass once the learner has held the draw for this many moves. */
export const DRAW_HOLD_MOVES = 8;

/**
 * `kept`: a quick round's moves were all played and the result still stands.
 * `found`: a puzzle's only move. `judged`: a safe-or-blunder call was right.
 */
export type PassReason = 'promoted' | 'checkmate' | 'rook_won' | 'pawn_won' | 'held' | 'theoretical_draw' | 'kept' | 'found' | 'judged';
/**
 * `repetition`: a win theme reached threefold repetition, a draw by rule.
 * `stalemate`: the learner's move stalemated a lost king.
 * `missed`: a puzzle answered with another move. `misjudged`: a wrong safe-or-blunder call.
 */
export type FailReason = 'result_changed' | 'move_cap' | 'repetition' | 'stalemate' | 'missed' | 'misjudged';

export type FinishVerdict =
  | { status: 'continue' }
  | { status: 'pass'; reason: PassReason }
  | { status: 'fail'; reason: FailReason };

/** Board facts the rules need, read from the position after a move. */
export interface BoardFacts {
  checkmate: boolean;
  stalemate: boolean;
  insufficientMaterial: boolean;
  threefoldRepetition: boolean;
  /** Pawns belonging to the side trying to win. */
  attackerPawns: number;
  /** Rooks belonging to the side trying to draw. */
  defenderRooks: number;
  /** Queens belonging to the side trying to win (e.g. after a pawn race). */
  attackerQueens: number;
  /** The side trying to draw has nothing but its king. */
  defenderBare: boolean;
}

export interface UserMoveInput {
  goal: PracticeGoal;
  /** Learner's tablebase outcome after their move (learner = side that moved). */
  outcomeAfter: Outcome;
  /** Learner moves made so far, including this one. */
  userMoves: number;
  /** This move promoted a pawn. */
  promoted: boolean;
  facts: BoardFacts;
  holdMoves?: number;
  /** A quick round: passes once this many moves keep the result. */
  keepMoves?: number;
}

/** Does this outcome still meet the goal? Draw themes accept a win too. */
export function meetsGoal(goal: PracticeGoal, outcome: Outcome): boolean {
  return goal === 'draw' ? outcome !== 'loss' : outcome === 'win';
}

/** The attack is over: no pawn left to push and no queen to attack with. */
function theoreticalDraw(facts: BoardFacts): boolean {
  return facts.stalemate || facts.insufficientMaterial || facts.threefoldRepetition
    || (facts.attackerPawns === 0 && facts.attackerQueens === 0);
}

export function afterUserMove(input: UserMoveInput): FinishVerdict {
  const { goal, facts } = input;
  if (goal !== 'draw' && facts.stalemate) return { status: 'fail', reason: 'stalemate' };
  if (!meetsGoal(goal, input.outcomeAfter)) return { status: 'fail', reason: 'result_changed' };

  if (goal === 'mate') {
    if (facts.checkmate) return { status: 'pass', reason: 'checkmate' };
    if (facts.threefoldRepetition) return { status: 'fail', reason: 'repetition' };
  } else if (goal === 'win-pawn') {
    if (facts.checkmate) return { status: 'pass', reason: 'checkmate' };
    if (facts.threefoldRepetition) return { status: 'fail', reason: 'repetition' };
    if (facts.defenderBare) return { status: 'pass', reason: 'pawn_won' };
  } else if (goal === 'promote') {
    if (facts.checkmate) return { status: 'pass', reason: 'checkmate' };
    if (facts.threefoldRepetition) return { status: 'fail', reason: 'repetition' };
    if (input.promoted) return { status: 'pass', reason: 'promoted' };
  } else if (goal === 'win') {
    if (facts.checkmate) return { status: 'pass', reason: 'checkmate' };
    if (facts.threefoldRepetition) return { status: 'fail', reason: 'repetition' };
    if (input.promoted) return { status: 'pass', reason: 'promoted' };
    if (facts.defenderRooks === 0) return { status: 'pass', reason: 'rook_won' };
  } else {
    if (theoreticalDraw(facts)) return { status: 'pass', reason: 'theoretical_draw' };
    if (input.userMoves >= (input.holdMoves ?? DRAW_HOLD_MOVES)) return { status: 'pass', reason: 'held' };
  }

  if (input.keepMoves && input.userMoves >= input.keepMoves) return { status: 'pass', reason: 'kept' };
  if (input.userMoves >= MOVE_CAP) return { status: 'fail', reason: 'move_cap' };
  return { status: 'continue' };
}

/**
 * After the computer replies. The computer never worsens its own tablebase
 * result, but in a win theme it can repeat the position a third time, which
 * draws by rule. A draw theme can be settled by the attacker giving up its
 * last pawn, and a win theme by the defender giving up its rook.
 */
export function afterComputerMove(goal: PracticeGoal, facts: BoardFacts): FinishVerdict {
  if (goal === 'draw' && theoreticalDraw(facts)) return { status: 'pass', reason: 'theoretical_draw' };
  if (goal !== 'draw' && facts.threefoldRepetition) return { status: 'fail', reason: 'repetition' };
  if (goal === 'win' && facts.defenderRooks === 0) return { status: 'pass', reason: 'rook_won' };
  return { status: 'continue' };
}

/**
 * Read BoardFacts off a position. `game` should carry move history when
 * repetition matters; a bare FEN reports no repetition.
 */
export function boardFacts(game: Chess, attacker: Side): BoardFacts {
  const attackerColor = attacker === 'white' ? 'w' : 'b';
  let attackerPawns = 0;
  let defenderRooks = 0;
  let attackerQueens = 0;
  let defenderPieces = 0;
  for (const row of game.board()) {
    for (const piece of row) {
      if (!piece) continue;
      if (piece.type === 'p' && piece.color === attackerColor) attackerPawns += 1;
      if (piece.type === 'r' && piece.color !== attackerColor) defenderRooks += 1;
      if (piece.type === 'q' && piece.color === attackerColor) attackerQueens += 1;
      if (piece.type !== 'k' && piece.color !== attackerColor) defenderPieces += 1;
    }
  }
  return {
    checkmate: game.isCheckmate(),
    stalemate: game.isStalemate(),
    insufficientMaterial: game.isInsufficientMaterial(),
    threefoldRepetition: game.isThreefoldRepetition(),
    attackerPawns,
    defenderRooks,
    attackerQueens,
    defenderBare: defenderPieces === 0,
  };
}
