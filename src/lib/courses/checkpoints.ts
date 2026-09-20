// Plan-checkpoint detection for the Lucena position, as pure functions on a
// FEN — used by Practice mode to give a soft note when a move keeps the
// win but skips a cleaner, not-yet-achieved checkpoint.
//
// Intentionally duplicated (not imported) from scripts/courses/lib/
// checkpoints.mjs, which is Node-only ESM and generation-pipeline-specific
// — this is the small, framework-agnostic TS port for the browser.

import { Chess } from 'chess.js';

export interface PlanCheckpointDef { id: string; label: string; }

export const CHECKPOINTS: PlanCheckpointDef[] = [
  { id: 'king-to-queening-square', label: 'King to the queening square' },
  { id: 'cut-off-king', label: 'Cut off the king' },
  { id: 'king-out', label: 'King out' },
  { id: 'build-bridge', label: 'Build the bridge' },
];

const squareFile = (sq: string) => sq.charCodeAt(0) - 97;
const squareRank = (sq: string) => +sq[1] - 1;

function findSquare(chess: Chess, color: 'w' | 'b', type: string): string | null {
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const sq = board[r][f];
      if (sq && sq.color === color && sq.type === type) return String.fromCharCode(97 + f) + (8 - r);
    }
  }
  return null;
}

function findAllSquares(chess: Chess, color: 'w' | 'b', type: string): string[] {
  const out: string[] = [];
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const sq = board[r][f];
      if (sq && sq.color === color && sq.type === type) out.push(String.fromCharCode(97 + f) + (8 - r));
    }
  }
  return out;
}

function pawnFile(chess: Chess): number | null {
  const pawnSq = findSquare(chess, 'w', 'p');
  if (pawnSq) return squareFile(pawnSq);
  const qSq = findSquare(chess, 'w', 'q');
  return qSq ? squareFile(qSq) : null;
}

export function hasKingToQueeningSquare(fen: string, knownPawnFile: number | null = null): boolean {
  const chess = new Chess(fen);
  const pFile = knownPawnFile ?? pawnFile(chess);
  if (pFile == null) return false;
  const wk = findSquare(chess, 'w', 'k');
  if (!wk) return false;
  return squareFile(wk) === pFile && squareRank(wk) === 7;
}

export function hasCutOffKing(fen: string, knownPawnFile: number | null = null): boolean {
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

export function hasKingOut(fen: string, knownPawnFile: number | null = null): boolean {
  const chess = new Chess(fen);
  const pFile = knownPawnFile ?? pawnFile(chess);
  if (pFile == null) return false;
  const wk = findSquare(chess, 'w', 'k');
  if (!wk) return false;
  return !(squareFile(wk) === pFile && squareRank(wk) === 7);
}

export function hasBuiltBridge(fen: string): boolean {
  const chess = new Chess(fen);
  return findAllSquares(chess, 'w', 'r').some((sq) => squareRank(sq) === 3);
}

const DETECTORS: Record<string, (fen: string, pawnFileIdx: number | null) => boolean> = {
  'king-to-queening-square': hasKingToQueeningSquare,
  'cut-off-king': hasCutOffKing,
  'king-out': hasKingOut,
  'build-bridge': (fen) => hasBuiltBridge(fen),
};

export function evaluateCheckpoints(fen: string, pawnFileIdx: number | null): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const cp of CHECKPOINTS) out[cp.id] = DETECTORS[cp.id](fen, pawnFileIdx);
  return out;
}

export function nextUnmetCheckpoint(achieved: Set<string>): string | null {
  for (const cp of CHECKPOINTS) if (!achieved.has(cp.id)) return cp.id;
  return null;
}
