import { Chess } from 'chess.js';

function kingSquare(game, color) {
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece?.type === 'k' && piece.color === color) return piece.square;
    }
  }
  return null;
}

/**
 * Fast generation-time legality check for the position classes produced by
 * the course builders. The canonical shipped-content gate remains
 * python-chess (verify/legality/checker.py); this closes chess.js's known
 * gap before a candidate is sent to a tablebase or written to course JSON.
 */
export function validateGeneratedPosition(fen) {
  let game;
  try {
    game = new Chess(fen);
  } catch (error) {
    return { valid: false, reasons: ['UNPARSEABLE_FEN'], error };
  }

  const whiteKing = kingSquare(game, 'w');
  const blackKing = kingSquare(game, 'b');
  const reasons = [];

  if (whiteKing && blackKing) {
    const fileDistance = Math.abs(whiteKing.charCodeAt(0) - blackKing.charCodeAt(0));
    const rankDistance = Math.abs(Number(whiteKing[1]) - Number(blackKing[1]));
    if (fileDistance <= 1 && rankDistance <= 1) reasons.push('KINGS_ADJACENT');
  }

  // A legal position may have the side to move in check. It may not have
  // the side that supposedly just moved still in check. chess.js accepts
  // that impossible history and can subsequently generate king captures.
  const movingColor = game.turn();
  const nonMovingColor = movingColor === 'w' ? 'b' : 'w';
  const nonMovingKing = kingSquare(game, nonMovingColor);
  if (nonMovingKing && game.isAttacked(nonMovingKing, movingColor)) {
    reasons.push('OPPOSITE_SIDE_IN_CHECK');
  }

  return { valid: reasons.length === 0, reasons: [...new Set(reasons)], game };
}

export function sideToMoveFromFen(fen) {
  return fen.split(/\s+/)[1] === 'b' ? 'black' : 'white';
}
