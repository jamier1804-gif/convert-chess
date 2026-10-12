// Lesson-concept geometry for Lesson Challenges. The tablebase proves a
// challenge is chess-correct; these prove it is about the LESSON — that the
// result really is decided by the rule the lesson taught, not by something
// else in the position. The build compares both and rejects the challenge
// when they disagree.

import { Chess } from 'chess.js';

const FILES = 'abcdefgh';

function pieces(fen) {
  const out = [];
  const game = new Chess(fen);
  for (const row of game.board()) {
    for (const piece of row) if (piece) out.push(piece);
  }
  return out;
}

const chebyshev = (a, b) => Math.max(
  Math.abs(FILES.indexOf(a[0]) - FILES.indexOf(b[0])),
  Math.abs(Number(a[1]) - Number(b[1])),
);

/**
 * Rule of the Square for king + pawn vs king: does the lone king catch the
 * pawn? Returns 'catch' or 'promote', or null when the position is not a
 * single pawn against a bare king.
 *
 * The pawn needs n moves to promote (one fewer from its starting square,
 * because of the two-square first move). The king catches it when its
 * distance to the promotion square is at most n with the pawn's side to
 * move, or n + 1 with the king's side to move (it gets the first step).
 */
export function squareVerdict(fen) {
  const all = pieces(fen);
  const pawns = all.filter((p) => p.type === 'p');
  if (pawns.length !== 1 || all.length !== 3) return null;
  const pawn = pawns[0];
  const defenderColor = pawn.color === 'w' ? 'b' : 'w';
  const defenderKing = all.find((p) => p.type === 'k' && p.color === defenderColor);

  const rank = Number(pawn.square[1]);
  const advanced = pawn.color === 'w' ? rank : 9 - rank; // 2..7 from the pawn's side
  const movesToPromote = 8 - advanced - (advanced === 2 ? 1 : 0);
  const promotionSquare = pawn.square[0] + (pawn.color === 'w' ? '8' : '1');
  const distance = chebyshev(defenderKing.square, promotionSquare);
  const defenderToMove = new Chess(fen).turn() === defenderColor;
  return distance <= movesToPromote + (defenderToMove ? 1 : 0) ? 'catch' : 'promote';
}

/** The pawn side's king moved to each corner, farthest from the pawn first.
 * If the result is unchanged with that king far away, it was only a
 * bystander and the square alone decides the race. Callers must still
 * legality-check each candidate. */
export function attackerKingFarAwayCandidates(fen) {
  const all = pieces(fen);
  const pawn = all.find((p) => p.type === 'p');
  const attackerKing = all.find((p) => p.type === 'k' && p.color === pawn.color);
  return ['a1', 'a8', 'h1', 'h8']
    .filter((sq) => sq !== pawn.square && !all.some((p) => p.square === sq && p !== attackerKing))
    .sort((a, b) => chebyshev(b, pawn.square) - chebyshev(a, pawn.square))
    .map((corner) => {
      const game = new Chess(fen);
      game.remove(attackerKing.square);
      game.put({ type: 'k', color: pawn.color }, corner);
      return game.fen();
    });
}

/** Kings on the same file or rank with exactly one square between them. */
export function kingsInDirectOpposition(fen) {
  const kings = pieces(fen).filter((p) => p.type === 'k').map((p) => p.square);
  const [a, b] = kings;
  const df = Math.abs(FILES.indexOf(a[0]) - FILES.indexOf(b[0]));
  const dr = Math.abs(Number(a[1]) - Number(b[1]));
  return (df === 0 && dr === 2) || (dr === 0 && df === 2);
}

/** The same position with the other side to move (en passant cleared). */
export function withOtherSideToMove(fen) {
  const parts = fen.split(' ');
  parts[1] = parts[1] === 'w' ? 'b' : 'w';
  parts[3] = '-';
  return parts.join(' ');
}

/** The position after `uci`, or null if the move is illegal there. */
export function fenAfter(fen, uci) {
  try {
    const game = new Chess(fen);
    game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return game.fen();
  } catch {
    return null;
  }
}
