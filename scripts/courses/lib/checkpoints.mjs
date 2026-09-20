/**
 * scripts/courses/lib/checkpoints.mjs
 *
 * Plan-checkpoint detection for the Lucena position, as pure functions on a
 * FEN. Used both to steer the attacker's move choice during generation
 * (prefer the move that progresses the next unmet checkpoint) and to label
 * which mainline step first achieves each one.
 *
 * The four checkpoints, in the order the technique is taught:
 *   0. king-to-queening-square — the attacking king reaches the square
 *                        directly in front of the pawn. Vacuously true from
 *                        move 1 in every "standard setup" line (the king is
 *                        already there); only does real work in an
 *                        "approach" line where the king starts elsewhere
 *                        and has to walk in first, dodging checks.
 *   1. cut-off-king   — the defending king is cut off from the pawn's file
 *                        by the attacking rook, by at least 2 files.
 *   2. king-out       — the attacking king has stepped off the pawn's
 *                        queening square, clearing its own promotion path.
 *   3. build-bridge   — the attacking rook has reached the 4th rank,
 *                        ready to shield the king from checks along it.
 *
 * NOTE: this logic is intentionally duplicated (not imported) from
 * src/lib when Phase 2 is built — see the open item in the project plan
 * about where shared checkpoint logic should ultimately live.
 */

import { Chess } from 'chess.js';

export const CHECKPOINTS = [
  { id: 'king-to-queening-square', label: 'King to the queening square' },
  { id: 'cut-off-king', label: 'Cut off the king' },
  { id: 'king-out', label: 'King out' },
  { id: 'build-bridge', label: 'Build the bridge' },
];

const squareFile = (sq) => sq.charCodeAt(0) - 97; // 'a'..'h' -> 0..7
const squareRank = (sq) => +sq[1] - 1; // '1'..'8' -> 0..7

function findSquare(chess, color, type) {
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const sq = board[r][f];
      if (sq && sq.color === color && sq.type === type) return String.fromCharCode(97 + f) + (8 - r);
    }
  }
  return null;
}

function findAllSquares(chess, color, type) {
  const out = [];
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const sq = board[r][f];
      if (sq && sq.color === color && sq.type === type) out.push(String.fromCharCode(97 + f) + (8 - r));
    }
  }
  return out;
}

/** The pawn's file — the fixed reference every checkpoint is measured
 * against. Once the pawn has promoted, callers should pass the ORIGINAL
 * pawn file explicitly (via `knownPawnFile`) rather than relying on the
 * fallback below, since the queen can move away from that file. */
function pawnFile(chess) {
  const pawnSq = findSquare(chess, 'w', 'p');
  if (pawnSq) return squareFile(pawnSq);
  const qSq = findSquare(chess, 'w', 'q');
  return qSq ? squareFile(qSq) : null;
}

/**
 * Checkpoint 0: the attacking king is on the queening square (the pawn's
 * file, rank 8) — the prerequisite every other checkpoint assumes. True
 * from the start in every standard-setup line; only an "approach" line
 * (king starts elsewhere) achieves it partway through.
 */
export function hasKingToQueeningSquare(fen, knownPawnFile = null) {
  const chess = new Chess(fen);
  const pFile = knownPawnFile ?? pawnFile(chess);
  if (pFile == null) return false;
  const wk = findSquare(chess, 'w', 'k');
  if (!wk) return false;
  return squareFile(wk) === pFile && squareRank(wk) === 7;
}

/**
 * Checkpoint 1: the black king is cut off from the pawn's file — it sits
 * at least 2 files away, with a white rook occupying a file strictly
 * between the king's file and the pawn's file (the rook, not just
 * distance, is what's doing the cutting).
 */
export function hasCutOffKing(fen, knownPawnFile = null) {
  const chess = new Chess(fen);
  const pFile = knownPawnFile ?? pawnFile(chess);
  if (pFile == null) return false;
  const bk = findSquare(chess, 'b', 'k');
  if (!bk) return false;
  const bkFile = squareFile(bk);
  if (Math.abs(bkFile - pFile) < 2) return false;
  const lo = Math.min(pFile, bkFile);
  const hi = Math.max(pFile, bkFile);
  return findAllSquares(chess, 'w', 'r').some((sq) => {
    const rf = squareFile(sq);
    return rf > lo && rf < hi;
  });
}

/**
 * Checkpoint 2: the attacking king has stepped off the pawn's queening
 * square (rank 8 on the pawn's file), clearing the path to promote. Only
 * meaningful once checkpoint 0 has actually been achieved by a real move
 * (in a standard-setup line it's pre-seeded, same as before).
 */
export function hasKingOut(fen, knownPawnFile = null) {
  const chess = new Chess(fen);
  const pFile = knownPawnFile ?? pawnFile(chess);
  if (pFile == null) return false;
  const wk = findSquare(chess, 'w', 'k');
  if (!wk) return false;
  return !(squareFile(wk) === pFile && squareRank(wk) === 7);
}

/**
 * Checkpoint 3: the attacking rook has reached the 4th rank, ready to cut
 * off checks along it once the king steps into the open.
 */
export function hasBuiltBridge(fen) {
  const chess = new Chess(fen);
  return findAllSquares(chess, 'w', 'r').some((sq) => squareRank(sq) === 3); // rank 4 => index 3
}

const DETECTORS = {
  'king-to-queening-square': hasKingToQueeningSquare,
  'cut-off-king': hasCutOffKing,
  'king-out': hasKingOut,
  'build-bridge': hasBuiltBridge,
};

/** Evaluate all checkpoints for a FEN, returning { id: boolean }. */
export function evaluateCheckpoints(fen, pawnFileIdx) {
  const out = {};
  for (const cp of CHECKPOINTS) out[cp.id] = DETECTORS[cp.id](fen, pawnFileIdx);
  return out;
}

/** Given the checkpoints already satisfied at some point in the line,
 * return the id of the earliest one NOT yet satisfied, or null if all are. */
export function nextUnmetCheckpoint(achieved) {
  for (const cp of CHECKPOINTS) if (!achieved.has(cp.id)) return cp.id;
  return null;
}
