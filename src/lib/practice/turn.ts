import { Chess, type Move } from 'chess.js';
import { chooseDefenderMove, type DefenderCandidate } from './defender';
import { afterComputerMove, afterUserMove, boardFacts, meetsGoal, MOVE_CAP, type FailReason, type PassReason, type PracticeGoal } from './finish';
import { otherSide, outcomeForMoveMaker, outcomeForMover, type Side } from './tablebase';

/**
 * One request/response step of a practice play-out. The client sends the
 * start position and every move played so far; this replays them, judges the
 * learner's latest move against the tablebase, and picks the computer's reply.
 *
 * Pure apart from the injected `lookup`, so it is unit-testable offline.
 */

export interface TablebaseMove { uci: string; san?: string; category: string; dtz: number | null }
export interface TablebaseLookup { category: string; dtz: number | null; moves: TablebaseMove[] }
export type LookupFn = (fen: string) => Promise<TablebaseLookup>;

export interface TurnPosition {
  fen: string;
  sideToPlay: Side;
  goal: PracticeGoal;
}

export interface TurnInput {
  position: TurnPosition;
  /** UCI moves from the start position, both sides, in order. */
  moves: string[];
  lookup: LookupFn;
  /** Optional warm-up for the position after the computer's reply. */
  prefetch?: (fen: string) => void;
  random?: () => number;
  /** Draw themes: how many computer candidates get a learner-reply look-ahead. */
  lookaheadCandidates?: number;
  /**
   * Skip the look-ahead above this many pieces. Up to 5 pieces the server's
   * own tablebase answers instantly; above that every probe is a call to
   * Lichess, and the look-ahead's extra probes made each move take seconds.
   */
  lookaheadMaxPieces?: number;
  /**
   * Optional Maia lookup: how likely a human is to play each move in a
   * position. The computer then picks the most human of its sound moves.
   */
  humanProbabilities?: (fen: string) => Promise<ReadonlyMap<string, number> | null>;
  /** A quick round: passes once the learner has kept the result for this many moves. */
  keepMoves?: number;
  /** Report the learner's checked move before choosing the computer reply. */
  onVerdict?: (correct: boolean) => void;
}

export interface ComputerReply { uci: string; san: string; givesCheck: boolean }

export type TurnResult =
  /** Learner to move; nothing to judge. The position was prefetched. */
  | { status: 'ready'; userMoves: number }
  | { status: 'continue'; userMoves: number; reply: ComputerReply | null }
  | { status: 'pass'; reason: PassReason; userMoves: number; reply: ComputerReply | null }
  | {
      status: 'fail';
      reason: FailReason;
      userMoves: number;
      /** The learner's move that changed the result (SAN). */
      played: string;
      /** Moves that would have kept the result (SAN), best first. */
      alternatives: string[];
      /** Set when the computer's reply is what ended it (repetition). */
      reply?: ComputerReply;
    };

export class TurnError extends Error {
  constructor(public code: 'invalid_moves' | 'tablebase_unavailable', message: string) {
    super(message);
  }
}

export const MAX_ALTERNATIVES = 3;

function colorOf(side: Side): 'w' | 'b' {
  return side === 'white' ? 'w' : 'b';
}

function applyUci(game: Chess, uci: string): Move | null {
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return null;
  try {
    return game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  } catch {
    return null;
  }
}

/** Learner moves played; the computer's checks in a row at the end of the game. */
function countMoves(history: Move[], learner: 'w' | 'b'): { userMoves: number; computerChecks: number } {
  let userMoves = 0;
  for (const move of history) if (move.color === learner) userMoves += 1;
  let computerChecks = 0;
  for (let index = history.length - 1; index >= 0; index -= 1) {
    const move = history[index];
    if (move.color === learner) continue;
    if (!move.san.includes('+')) break;
    computerChecks += 1;
  }
  return { userMoves, computerChecks };
}

async function safeLookup(lookup: LookupFn, fen: string): Promise<TablebaseLookup> {
  try {
    return await lookup(fen);
  } catch (error) {
    throw new TurnError('tablebase_unavailable', error instanceof Error ? error.message : 'tablebase unavailable');
  }
}

function sanFor(fen: string, uci: string): string {
  const game = new Chess(fen);
  return applyUci(game, uci)?.san ?? uci;
}

/** Keeping moves, best first: fastest win, or any draw. */
function alternatives(fen: string, lookup: TablebaseLookup, goal: PracticeGoal): string[] {
  return lookup.moves
    .flatMap((move) => {
      const outcome = outcomeForMoveMaker(move.category);
      return outcome && meetsGoal(goal, outcome) ? [{ move, outcome }] : [];
    })
    .sort((a, b) => {
      if (a.outcome !== b.outcome) return a.outcome === 'win' ? -1 : 1;
      return Math.abs(a.move.dtz ?? 0) - Math.abs(b.move.dtz ?? 0);
    })
    .slice(0, MAX_ALTERNATIVES)
    .map(({ move }) => move.san ?? sanFor(fen, move.uci));
}

function shuffled<T>(values: T[], random: () => number): T[] {
  const out = [...values];
  for (let index = out.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [out[index], out[swap]] = [out[swap], out[index]];
  }
  return out;
}

async function computerReply(
  game: Chess,
  input: TurnInput,
  computerChecks: number,
): Promise<{ reply: ComputerReply; game: Chess }> {
  const fen = game.fen();
  // Maia runs alongside the tablebase lookup. It only re-ranks moves the
  // tablebase allows; if it can't answer, the computer picks as it did
  // without it.
  const humanPromise = input.humanProbabilities
    ? input.humanProbabilities(fen).catch(() => null)
    : Promise.resolve(null);
  const lookup = await safeLookup(input.lookup, fen);
  let candidates: DefenderCandidate[] = lookup.moves.flatMap((move) => {
    const child = new Chess(fen);
    const played = applyUci(child, move.uci);
    if (!played) return [];
    const hangsMaterial = child.moves({ verbose: true }).some((reply) => !!reply.captured);
    return [{ uci: move.uci, category: move.category, dtz: move.dtz, givesCheck: child.inCheck(), capture: !!played.captured, hangsMaterial }];
  });

  // In a draw the computer is the attacker; DTZ says nothing, so look one
  // learner reply ahead on a few candidates to find the most testing move.
  const lookahead = input.lookaheadCandidates ?? 0;
  const pieces = fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;
  if (input.position.goal === 'draw' && lookahead > 0 && candidates.length > 1 && pieces <= (input.lookaheadMaxPieces ?? Infinity)) {
    const drawing = candidates.filter((candidate) => outcomeForMoveMaker(candidate.category) === 'draw');
    const sample = shuffled(drawing, input.random ?? Math.random).slice(0, lookahead);
    const probed = await Promise.all(sample.map(async (candidate) => {
      const child = new Chess(fen);
      applyUci(child, candidate.uci);
      try {
        const replies = await input.lookup(child.fen());
        const holding = replies.moves.filter((move) => {
          const outcome = outcomeForMoveMaker(move.category);
          return outcome !== null && outcome !== 'loss';
        }).length;
        return { uci: candidate.uci, total: replies.moves.length, holding };
      } catch {
        return null; // Look-ahead is optional; the candidate's own result is known.
      }
    }));
    const byUci = new Map(probed.flatMap((entry) => (entry ? [[entry.uci, entry]] : [])));
    candidates = candidates.map((candidate) => {
      const entry = byUci.get(candidate.uci);
      return entry ? { ...candidate, learnerReplies: { total: entry.total, holding: entry.holding } } : candidate;
    });
  }

  const humanProbabilities = await humanPromise;
  const choice = chooseDefenderMove(candidates, { consecutiveChecks: computerChecks, random: input.random, humanProbabilities });
  if (!choice) throw new TurnError('tablebase_unavailable', 'no tablebase-backed computer move');
  const played = applyUci(game, choice.uci);
  if (!played) throw new TurnError('tablebase_unavailable', 'computer move was illegal');
  input.prefetch?.(game.fen());
  return { reply: { uci: choice.uci, san: played.san, givesCheck: game.inCheck() }, game };
}

export async function playTurn(input: TurnInput): Promise<TurnResult> {
  const { position } = input;
  const learner = colorOf(position.sideToPlay);
  const attacker: Side = position.goal === 'draw' ? otherSide(position.sideToPlay) : position.sideToPlay;
  if (input.moves.length > MOVE_CAP * 2 + 2) throw new TurnError('invalid_moves', 'too many moves');

  const game = new Chess(position.fen);
  let before = game.fen();
  for (const uci of input.moves) {
    before = game.fen();
    if (!applyUci(game, uci)) throw new TurnError('invalid_moves', `illegal move ${uci}`);
  }
  const history = game.history({ verbose: true });
  const { userMoves, computerChecks } = countMoves(history, learner);

  if (game.turn() === learner) {
    input.prefetch?.(game.fen());
    return { status: 'ready', userMoves };
  }

  const last = history[history.length - 1];
  if (last && last.color === learner) {
    const judged = await safeLookup(input.lookup, before);
    const entry = judged.moves.find((move) => move.uci === input.moves[input.moves.length - 1]);
    const outcomeAfter = outcomeForMoveMaker(entry?.category);
    const outcomeBefore = outcomeForMover(judged.category);
    if (!entry || !outcomeAfter || !outcomeBefore) {
      throw new TurnError('tablebase_unavailable', 'tablebase has no verdict for that move');
    }
    const verdict = afterUserMove({
      goal: position.goal,
      outcomeAfter,
      userMoves,
      promoted: !!last.promotion,
      facts: boardFacts(game, attacker),
      keepMoves: input.keepMoves,
    });
    input.onVerdict?.(verdict.status !== 'fail');
    if (verdict.status === 'fail') {
      return {
        status: 'fail',
        reason: verdict.reason,
        userMoves,
        played: last.san,
        alternatives: verdict.reason === 'result_changed' || verdict.reason === 'stalemate'
          ? alternatives(before, judged, position.goal)
          : [],
      };
    }
    if (verdict.status === 'pass') return { status: 'pass', reason: verdict.reason, userMoves, reply: null };
  }

  if (game.isGameOver()) {
    // The finish rules settle every game-ending learner move, so this is only
    // reachable from a start position that is already over.
    throw new TurnError('invalid_moves', 'game is over');
  }
  const { reply } = await computerReply(game, input, computerChecks);
  const after = afterComputerMove(position.goal, boardFacts(game, attacker));
  if (after.status === 'pass') return { status: 'pass', reason: after.reason, userMoves, reply };
  if (after.status === 'fail') {
    return { status: 'fail', reason: after.reason, userMoves, played: reply.san, alternatives: [], reply };
  }
  return { status: 'continue', userMoves, reply };
}
