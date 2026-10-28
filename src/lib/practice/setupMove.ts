import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import { outcomeForMoveMaker, outcomeRank, type Side } from './tablebase';
import type { LookupFn } from './turn';

/**
 * Puzzle-style starts: the opponent plays a move, then it's your turn.
 *
 * A graded position whose stored FEN already has the opponent to move gets
 * that from the server's first reply. One with the learner to move gets a
 * setup move instead: one opponent move back in time, so the board can open
 * on the position before and play the opponent's move into the real one.
 * It's presentation only. Grading still starts from the stored FEN, and the
 * setup move is never part of the moves sent to the server.
 */

export interface SetupMove {
  /** The position before the opponent's move (opponent to move). */
  fen: string;
  /** The opponent's move, from `fen` into the stored position. */
  uci: string;
}

const FILES = 'abcdefgh';
const squareOf = (file: number, rank: number) => `${FILES[file]}${rank + 1}` as Square;

/** Squares a piece of this type could have come from to reach `to` (geometry only; legality is checked later). */
function originsFor(type: PieceSymbol, color: Color, to: Square): Square[] {
  const file = FILES.indexOf(to[0]);
  const rank = Number(to[1]) - 1;
  const out: Square[] = [];
  if (type === 'p') {
    // One square back, never onto its own back rank. Double steps would leave an en passant square.
    const from = color === 'w' ? rank - 1 : rank + 1;
    return from >= 1 && from <= 6 ? [squareOf(file, from)] : [];
  }
  const on = (f: number, r: number) => f >= 0 && f < 8 && r >= 0 && r < 8;
  const steps = (dirs: number[][], slide: boolean) => {
    for (const [df, dr] of dirs) {
      for (let n = 1; n < 8; n++) {
        const f = file + df * n;
        const r = rank + dr * n;
        if (!on(f, r)) break;
        out.push(squareOf(f, r));
        if (!slide) break;
      }
    }
  };
  const straight = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const diagonal = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  if (type === 'k') steps([...straight, ...diagonal], false);
  if (type === 'q') steps([...straight, ...diagonal], true);
  if (type === 'r') steps(straight, true);
  if (type === 'b') steps(diagonal, true);
  if (type === 'n') steps([[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], false);
  return out;
}

/** Small stable hash, so the same position always gets the same setup move. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function kingSquare(game: Chess, color: Color): Square | null {
  for (const row of game.board()) for (const piece of row) if (piece?.type === 'k' && piece.color === color) return piece.square;
  return null;
}

/**
 * Natural opponent moves into `fen`, the preferred one first; empty when
 * the opponent is already to move (the server plays its first move) or no
 * clean one exists.
 *
 * Only quiet moves are considered (single pawn steps and piece moves; no
 * captures, promotions, castling or en passant), and never one where the
 * opponent could have taken something instead: declining free material
 * looks odd, so such positions just start with the learner to move.
 */
export function setupCandidates(fen: string, sideToPlay: Side): SetupMove[] {
  const [, turn, castling, enPassant] = fen.split(' ');
  const learner: Color = sideToPlay === 'white' ? 'w' : 'b';
  if (turn !== learner || (castling && castling !== '-') || (enPassant && enPassant !== '-')) return [];
  const opponent: Color = learner === 'w' ? 'b' : 'w';

  let game: Chess;
  try { game = new Chess(fen); } catch { return []; }
  const target = game.board().map((row) => row.map((piece) => (piece ? piece.color + piece.type : '')).join()).join('/');

  const candidates: SetupMove[] = [];
  for (const row of game.board()) {
    for (const piece of row) {
      if (!piece || piece.color !== opponent) continue;
      for (const from of originsFor(piece.type, piece.color, piece.square)) {
        if (game.get(from)) continue;
        const before = new Chess(fen);
        before.remove(piece.square);
        before.put({ type: piece.type, color: opponent }, from);
        const parts = before.fen().split(' ');
        parts[1] = opponent;
        parts[3] = '-';
        let prior: Chess;
        try { prior = new Chess(parts.join(' ')); } catch { continue; }
        // The side not to move can't be in check.
        const learnerKing = kingSquare(prior, learner);
        if (!learnerKing || prior.isAttacked(learnerKing, opponent)) continue;
        const legal = prior.moves({ verbose: true });
        const move = legal.find((m) => m.from === from && m.to === piece.square && !m.captured);
        if (!move) continue;
        // Sanity: playing it must land exactly on the stored position.
        const check = new Chess(prior.fen());
        check.move({ from, to: piece.square });
        const landed = check.board().map((r) => r.map((p) => (p ? p.color + p.type : '')).join()).join('/');
        if (landed !== target || check.turn() !== learner) continue;
        if (legal.some((m) => m.captured)) continue;
        candidates.push({ fen: prior.fen(), uci: `${from}${piece.square}` });
      }
    }
  }
  // A pawn push is the clearest possible "last move" and is especially
  // useful in pawn-ending tests. Keep those ahead of reconstructed king or
  // piece moves, while retaining a stable order inside each group.
  const rotate = (items: SetupMove[], salt: string) => {
    const start = items.length ? hash(`${fen}:${salt}`) % items.length : 0;
    return [...items.slice(start), ...items.slice(0, start)];
  };
  const pawnPushes = candidates.filter((candidate) => game.get(candidate.uci.slice(2, 4) as Square)?.type === 'p');
  const otherMoves = candidates.filter((candidate) => game.get(candidate.uci.slice(2, 4) as Square)?.type !== 'p');
  return [...rotate(pawnPushes, 'pawn'), ...rotate(otherMoves, 'piece')];
}

/** The preferred natural move into `fen`, unchecked (see verifiedSetupMove). */
export function setupMove(fen: string, sideToPlay: Side): SetupMove | null {
  return setupCandidates(fen, sideToPlay)[0] ?? null;
}

/** How many candidates to check with the tablebase before giving up. */
const MAX_CHECKED = 4;

/**
 * A natural opponent move into `fen` that the tablebase confirms was one of
 * the opponent's best: it keeps the best result they had. The learner is
 * told the opponent never makes a mistake, so a setup move that threw away
 * a draw (or a win) would be a lie. Null if none checks out, or the
 * tablebase can't say: the position then just starts with the learner to move.
 */
export async function verifiedSetupMove(fen: string, sideToPlay: Side, lookup: LookupFn): Promise<SetupMove | null> {
  for (const candidate of setupCandidates(fen, sideToPlay).slice(0, MAX_CHECKED)) {
    let ranks: Map<string, number>;
    try {
      const tb = await lookup(candidate.fen);
      ranks = new Map(tb.moves.flatMap((move) => {
        const outcome = outcomeForMoveMaker(move.category);
        return outcome ? [[move.uci, outcomeRank(outcome)] as const] : [];
      }));
    } catch {
      return null;
    }
    const played = ranks.get(candidate.uci);
    if (played !== undefined && played === Math.max(...ranks.values())) return candidate;
  }
  return null;
}
