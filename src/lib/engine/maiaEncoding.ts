// Input and output layout of the Maia-3 human-move model (bin/maia3.onnx),
// kept free of any runtime so it can be unit-tested on its own.
//
// The model always sees the board from White's side: with Black to move,
// the position is flipped top-to-bottom and the colours swapped, and its
// moves come back in that flipped frame. It reads piece placement only (no
// castling or en-passant flags), which is all an endgame needs.

/** Piece channel order: White P N B R Q K, then Black p n b r q k. */
const PIECE_CHANNELS = 'PNBRQKpnbrqk';
const FILES = 'abcdefgh';

/** 64x64 from-to pairs, then 8x8 seventh-to-eighth-rank promotions x 4 pieces. */
export const MAIA_MOVE_COUNT = 64 * 64 + 8 * 8 * 4;
const PROMOTION_PIECES = 'qrbn';

const squareIndex = (square: string) => (Number(square[1]) - 1) * 8 + FILES.indexOf(square[0]);
const mirrorSquare = (square: string) => square[0] + (9 - Number(square[1]));

const swapCase = (ch: string) => (ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase());

/** (64, 12) one-hot board, squares a1..h8, from the mover's point of view. */
export function maiaTokens(fen: string): Float32Array {
  const [placement, turn] = fen.split(' ');
  let rows = placement.split('/');
  if (turn === 'b') rows = rows.slice().reverse().map((row) => row.replace(/[a-zA-Z]/g, swapCase));
  const tokens = new Float32Array(64 * 12);
  rows.forEach((row, r) => {
    let file = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) {
        file += Number(ch);
        continue;
      }
      const channel = PIECE_CHANNELS.indexOf(ch);
      if (channel >= 0) tokens[((7 - r) * 8 + file) * 12 + channel] = 1;
      file += 1;
    }
  });
  return tokens;
}

/** Index of a real-board UCI move in the model's move logits, or -1. */
export function maiaMoveIndex(uci: string, blackToMove: boolean): number {
  let from = uci.slice(0, 2);
  let to = uci.slice(2, 4);
  if (blackToMove) {
    from = mirrorSquare(from);
    to = mirrorSquare(to);
  }
  const promotion = uci[4];
  if (!promotion) return squareIndex(from) * 64 + squareIndex(to);
  if (from[1] !== '7' || to[1] !== '8') return -1;
  const piece = PROMOTION_PIECES.indexOf(promotion.toLowerCase());
  if (piece < 0) return -1;
  return 64 * 64 + (FILES.indexOf(from[0]) * 8 + FILES.indexOf(to[0])) * 4 + piece;
}

/**
 * Softmax of the model's logits over the given legal moves: how likely a
 * human of the requested rating is to play each one.
 */
export function maiaProbabilities(logits: ArrayLike<number>, legalUcis: string[], blackToMove: boolean): Map<string, number> {
  const scored = legalUcis.flatMap((uci) => {
    const index = maiaMoveIndex(uci, blackToMove);
    return index >= 0 ? [{ uci, logit: logits[index] }] : [];
  });
  const probabilities = new Map<string, number>();
  if (!scored.length) return probabilities;
  const max = Math.max(...scored.map((s) => s.logit));
  const weights = scored.map((s) => Math.exp(s.logit - max));
  const total = weights.reduce((a, b) => a + b, 0);
  scored.forEach((s, i) => probabilities.set(s.uci, weights[i] / total));
  return probabilities;
}
