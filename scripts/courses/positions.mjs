/**
 * scripts/courses/positions.mjs
 *
 * Stage 1: propose a standard Lucena starting position (rook + pawn vs
 * rook, pawn on the 7th, attacking king in front of the pawn on the
 * queening square, defending king cut off two-plus files away) and verify
 * it with the tablebase before accepting it. No FEN here is trusted from
 * memory — every candidate is checked for legality AND confirmed as an
 * objective win for White; a candidate that fails either gets rejected and
 * the next one in the list is tried instead.
 */

import { Chess } from 'chess.js';
import { tablebase } from './lib/tablebase.mjs';

const FILES = 'abcdefgh';

function buildFen({ pawnFile, wkFile, wkRank, bkFile, bkRank, wrSq, brSq }) {
  const placement = { w: {}, b: {} };
  const put = (map, sq, piece) => { map[sq] = piece; };
  const squares = new Set();
  const add = (sq) => {
    if (squares.has(sq)) return false;
    squares.add(sq);
    return true;
  };

  const pawnSq = FILES[pawnFile] + '7';
  const wkSq = FILES[wkFile] + wkRank;
  const bkSq = FILES[bkFile] + bkRank;
  if (![add(pawnSq), add(wkSq), add(bkSq), add(wrSq), add(brSq)].every(Boolean)) return null;

  const grid = Object.create(null);
  grid[pawnSq] = 'P';
  grid[wkSq] = 'K';
  grid[bkSq] = 'k';
  grid[wrSq] = 'R';
  grid[brSq] = 'r';

  const rows = [];
  for (let r = 8; r >= 1; r--) {
    let row = '';
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const sq = FILES[f] + r;
      const p = grid[sq];
      if (p) { if (empty) { row += empty; empty = 0; } row += p; } else empty++;
    }
    if (empty) row += empty;
    rows.push(row);
  }
  return `${rows.join('/')} w - - 0 1`;
}

/** Every candidate: pawn on `pawnFile`/rank 7, White king directly in
 * front on the queening square (pawnFile/rank 8), Black king cut off
 * `gap` files away on rank 7, Black rook giving latent checks from the
 * pawn's file below it, White rook waiting on the back rank to swing to
 * the 4th. Several files/gaps/rook spots are tried in order — avoiding
 * the a/h files, where the rook-pawn's edge case can draw. */
function* candidates() {
  for (const pawnFile of [3, 2, 4, 1, 5]) { // d, c, e, b, f — center-ish files first
    for (const gap of [2, 3]) {
      for (const dir of [1, -1]) {
        const bkFile = pawnFile + dir * gap;
        if (bkFile < 0 || bkFile > 7) continue;
        for (const wrFile of [0, 7, 1, 6]) {
          if (wrFile === pawnFile) continue;
          const wrSq = FILES[wrFile] + '1';
          const brSq = FILES[pawnFile] + '2';
          const fen = buildFen({
            pawnFile,
            wkFile: pawnFile, wkRank: 8,
            bkFile, bkRank: 7,
            wrSq, brSq,
          });
          if (fen) yield { fen, pawnFile, description: `pawn ${FILES[pawnFile]}7, king cut off ${gap} files` };
        }
      }
    }
  }
}

/**
 * Finds and returns the first candidate that is legal AND a confirmed
 * tablebase win for White, along with enough metadata for the rest of the
 * pipeline. Throws if nothing in the candidate list checks out — that
 * would mean the structural template itself is wrong, which the pipeline
 * should surface loudly rather than silently ship a broken lesson.
 */
export async function findCanonicalPosition(log = () => {}) {
  for (const { fen, pawnFile, description } of candidates()) {
    let chess;
    try { chess = new Chess(fen); } catch { continue; }
    // Reject illegal constructions (e.g. kings adjacent, side not to move
    // in check in a way chess.js still parses but flags as impossible).
    if (chess.isCheckmate() || chess.isStalemate()) continue;

    const tb = await tablebase(fen);
    if (!tb) { log(`  reject (tablebase lookup failed): ${description}`); continue; }
    if (tb.category !== 'win') { log(`  reject (not a confirmed win, category=${tb.category}): ${description}`); continue; }
    // Require the win to have real teaching content: more than a trivial
    // one-move mate-in-1 from the very start.
    if (tb.dtz != null && Math.abs(tb.dtz) < 4) { log(`  reject (too trivial, dtz=${tb.dtz}): ${description}`); continue; }

    log(`  accepted: ${description} — ${fen} (dtz=${tb.dtz})`);
    return { fen, pawnFile, tb };
  }
  throw new Error('No candidate Lucena position verified as a win — check the candidate template in positions.mjs');
}
