/**
 * scripts/courses/variants.mjs
 *
 * Stage 4: generate Practice-mode starting positions by transforming the
 * canonical position — file shifts, a horizontal mirror, and one-square
 * nudges of the non-pawn pieces — keeping only the ones the tablebase
 * confirms are still a win with a comparable DTZ. Deliberately does NOT
 * touch the pawn or the attacking king's square, since those two squares
 * (pawn on the 7th, king in front of it) are the structural definition of
 * "a Lucena position" — moving them would produce a different ending
 * archetype, not a variant of this one.
 */

import { Chess } from 'chess.js';
import { tablebase } from './lib/tablebase.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';

const FILES = 'abcdefgh';
const sq = (f, r) => FILES[f] + (r + 1); // f,r are 0-indexed

function parsePlacement(fen) {
  const [placement] = fen.split(' ');
  const grid = Object.create(null);
  let r = 7;
  for (const row of placement.split('/')) {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) { f += +ch; continue; }
      grid[sq(f, r)] = ch;
      f++;
    }
    r--;
  }
  return grid;
}

function toFen(grid) {
  const rows = [];
  for (let r = 7; r >= 0; r--) {
    let row = '';
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = grid[sq(f, r)];
      if (p) { if (empty) { row += empty; empty = 0; } row += p; } else empty++;
    }
    if (empty) row += empty;
    rows.push(row);
  }
  return `${rows.join('/')} w - - 0 1`;
}

function shiftFiles(grid, df) {
  const out = Object.create(null);
  for (const [square, piece] of Object.entries(grid)) {
    const f = FILES.indexOf(square[0]) + df;
    const r = +square[1] - 1;
    if (f < 0 || f > 7) return null;
    const key = sq(f, r);
    if (out[key]) return null; // collision
    out[key] = piece;
  }
  return out;
}

function mirrorFiles(grid) {
  const out = Object.create(null);
  for (const [square, piece] of Object.entries(grid)) {
    const f = 7 - FILES.indexOf(square[0]);
    const r = +square[1] - 1;
    out[sq(f, r)] = piece;
  }
  return out;
}

function nudge(grid, pieceKey, df, dr, protectedSquares) {
  const entry = Object.entries(grid).find(([, p]) => p === pieceKey);
  if (!entry) return null;
  const [square, piece] = entry;
  const f = FILES.indexOf(square[0]) + df;
  const r = +square[1] - 1 + dr;
  if (f < 0 || f > 7 || r < 0 || r > 7) return null;
  const dest = sq(f, r);
  if (protectedSquares.has(dest)) return null;
  const out = { ...grid };
  delete out[square];
  if (out[dest]) return null; // collision
  out[dest] = piece;
  return out;
}

const NUDGE_DELTAS = [
  [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1],
  [2, 0], [-2, 0], [0, 2], [0, -2],
];

function* candidateGrids(canonicalGrid, pawnSquare, whiteKingSquare) {
  const protectedSquares = new Set([pawnSquare, whiteKingSquare]);

  for (const df of [-4, -3, -2, -1, 1, 2, 3, 4]) {
    const g = shiftFiles(canonicalGrid, df);
    if (g) yield { grid: g, transform: `shift-files-${df > 0 ? '+' : ''}${df}` };
  }

  const mirrored = mirrorFiles(canonicalGrid);
  yield { grid: mirrored, transform: 'mirror-files' };
  for (const df of [-3, -2, -1, 1, 2, 3]) {
    const g = shiftFiles(mirrored, df);
    if (g) yield { grid: g, transform: `mirror-files+shift-${df > 0 ? '+' : ''}${df}` };
  }

  for (const pieceKey of ['k', 'r']) { // black king, black rook
    for (const [df, dr] of NUDGE_DELTAS) {
      const g = nudge(canonicalGrid, pieceKey, df, dr, protectedSquares);
      if (g) yield { grid: g, transform: `nudge-b${pieceKey}-${df},${dr}` };
    }
  }
  for (const [df, dr] of NUDGE_DELTAS) {
    const g = nudge(canonicalGrid, 'R', df, dr, protectedSquares); // white rook
    if (g) yield { grid: g, transform: `nudge-wR-${df},${dr}` };
  }

  // Combine a shift with a black-king nudge for more coverage.
  for (const df of [-2, -1, 1, 2]) {
    const shifted = shiftFiles(canonicalGrid, df);
    if (!shifted) continue;
    for (const [ndf, ndr] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const pawnAfterShift = FILES[FILES.indexOf(pawnSquare[0]) + df] + pawnSquare[1];
      const kingAfterShift = FILES[FILES.indexOf(whiteKingSquare[0]) + df] + whiteKingSquare[1];
      const g = nudge(shifted, 'k', ndf, ndr, new Set([pawnAfterShift, kingAfterShift]));
      if (g) yield { grid: g, transform: `shift-${df > 0 ? '+' : ''}${df}+nudge-bk-${ndf},${ndr}` };
    }
  }
}

/**
 * Builds and verifies practice variants from the canonical position.
 * Returns up to `target` entries: { fen, transform, dtz }.
 */
export async function buildVariants(canonicalFen, canonicalDtz, { target = 24, log = () => {}, expectedResult = 'win' } = {}) {
  const grid = parsePlacement(canonicalFen);
  // The pawn anchors the shift/mirror transforms and can belong to either
  // side — Lucena's own lines always have White's pawn, but a defensive
  // course (Philidor, Vancura) has Black's pawn with White defending, so
  // this can't assume a color. The WHITE king is always protected from
  // nudges specifically, regardless of who has the pawn: in Lucena it's
  // the attacking king anchoring the template, in a defensive course it's
  // the defending king doing the same job.
  const pawnEntry = Object.entries(grid).find(([, p]) => p.toLowerCase() === 'p');
  const kingEntry = Object.entries(grid).find(([, p]) => p === 'K');
  if (!pawnEntry || !kingEntry) throw new Error('canonical FEN missing a pawn or the white king');

  // For a 'draw' line there's no meaningful DTZ to band around (a fortress
  // draw is typically dtz 0 or null) — a variant just needs to still BE a
  // draw. For 'win' lines, keep the DTZ-similarity band so a variant is
  // still a comparable difficulty, not a trivial or absurdly long win.
  const absDtz = Math.abs(canonicalDtz ?? 1) || 1;
  // The lower bound must never exceed the canonical position's own dtz —
  // otherwise a fast canonical win (e.g. dtz 1) makes every variant
  // reject, since nothing can be "faster" than the position it's a
  // variant of.
  const dtzLo = Math.min(absDtz, Math.max(1, Math.floor(absDtz * 0.4)));
  const dtzHi = Math.ceil(absDtz * 3);

  const accepted = [];
  const seen = new Set([canonicalFen.split(' ')[0]]);
  for (const { grid: g, transform } of candidateGrids(grid, pawnEntry[0], kingEntry[0])) {
    if (accepted.length >= target) break;
    const fen = toFen(g);
    const placement = fen.split(' ')[0];
    if (seen.has(placement)) continue;
    seen.add(placement);

    const legality = validateGeneratedPosition(fen);
    if (!legality.valid) {
      log(`  reject (illegal: ${legality.reasons.join('|')}): ${transform}`);
      continue;
    }
    const chess = legality.game;
    if (chess.isCheckmate() || chess.isStalemate() || chess.inCheck()) { log(`  reject (terminal/check at start): ${transform}`); continue; }

    const tb = await tablebase(fen);
    if (!tb) { log(`  reject (tablebase miss): ${transform}`); continue; }
    if (tb.category !== expectedResult) { log(`  reject (not a ${expectedResult}, category=${tb.category}): ${transform}`); continue; }
    // Local Syzygy WDL-only lookups always return dtz:null (canonicalDtz
    // will be null too in that case) — nothing meaningful to band around,
    // so skip the check entirely rather than reject everything against a
    // degenerate [1,3] band computed from a missing value.
    if (expectedResult === 'win' && canonicalDtz != null) {
      const dtz = Math.abs(tb.dtz ?? 0);
      if (dtz < dtzLo || dtz > dtzHi) { log(`  reject (dtz ${dtz} outside [${dtzLo},${dtzHi}]): ${transform}`); continue; }
    }

    accepted.push({ fen, transform, dtz: tb.dtz });
    log(`  accept: ${transform} — ${fen} (dtz=${tb.dtz})`);
  }

  return accepted;
}
