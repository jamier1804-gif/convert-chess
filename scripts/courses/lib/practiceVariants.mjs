/**
 * scripts/courses/lib/practiceVariants.mjs
 *
 * Practice-variant generation for courses that variants.mjs can't handle,
 * because variants.mjs requires exactly one pawn and a White king to anchor
 * its file-shift transforms. Two gaps it doesn't cover:
 *
 *   1. Pawnless mating drills (Bishop and Knight Mate, Stalemate and
 *      Perpetual Resources) — no pawn to anchor on, so this module
 *      translates the whole board rigidly and applies mirror/point
 *      reflections instead. A pure rigid transform preserves the position's
 *      exact relative geometry, so its tablebase category and DTZ should
 *      match the canonical position exactly.
 *   2. Courses where the learner sometimes plays Black (Short-Side
 *      Defence) — variants.mjs hardcodes "w" as the side to move in every
 *      generated FEN, which is silently wrong for any line whose canonical
 *      position starts with Black to move.
 *
 * Both generators here compare a candidate's tablebase category against the
 * CANONICAL position's own category (queried fresh, from the same side to
 * move), rather than against the course's "win"/"draw" expectedResult
 * label — expectedResult describes the eventual game outcome, not
 * necessarily "the side to move at ply 1 wins," so matching the canonical
 * category sidesteps that ambiguity entirely.
 */

import { Chess } from 'chess.js';
import { tablebase } from './tablebase.mjs';
import { validateGeneratedPosition } from './positionLegality.mjs';

const FILES = 'abcdefgh';
const sq = (f, r) => FILES[f] + (r + 1);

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

function toPlacement(grid) {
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
  return rows.join('/');
}

function mirrorFiles(grid) {
  const out = Object.create(null);
  for (const [square, piece] of Object.entries(grid)) {
    const f = 7 - FILES.indexOf(square[0]);
    out[sq(f, +square[1] - 1)] = piece;
  }
  return out;
}

function mirrorRanks(grid) {
  const out = Object.create(null);
  for (const [square, piece] of Object.entries(grid)) {
    const r = 7 - (+square[1] - 1);
    out[sq(FILES.indexOf(square[0]), r)] = piece;
  }
  return out;
}

function shiftBoard(grid, df, dr) {
  const out = Object.create(null);
  for (const [square, piece] of Object.entries(grid)) {
    const f = FILES.indexOf(square[0]) + df;
    const r = +square[1] - 1 + dr;
    if (f < 0 || f > 7 || r < 0 || r > 7) return null;
    const key = sq(f, r);
    if (out[key]) return null;
    out[key] = piece;
  }
  return out;
}

function nudge(grid, pieceKey, df, dr, protectedSquares = new Set()) {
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
  if (out[dest]) return null;
  out[dest] = piece;
  return out;
}

const NUDGE_DELTAS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];

async function evaluateCandidate({ grid, transform, sideToMove, seen, canonical, log, target, accepted, state, maxAttempts }) {
  if (accepted.length >= target) return true;
  if (state && state.attempts >= maxAttempts) return true;
  const placement = toPlacement(grid);
  if (seen.has(placement)) return false;
  seen.add(placement);
  const fen = `${placement} ${sideToMove} - - 0 1`;

  const legality = validateGeneratedPosition(fen);
  if (!legality.valid) { log(`  reject (illegal: ${legality.reasons.join('|')}): ${transform}`); return false; }
  const chess = legality.game;
  if (chess.isCheckmate() || chess.isStalemate() || chess.inCheck()) {
    log(`  reject (terminal/check at start): ${transform}`);
    return false;
  }

  if (state) state.attempts += 1;
  const tb = await tablebase(fen);
  if (!tb) { log(`  reject (tablebase miss): ${transform}`); return false; }
  if (tb.category !== canonical.category) {
    log(`  reject (category ${tb.category} != ${canonical.category}): ${transform}`);
    return false;
  }
  // Only band by DTZ for decisive results — a drawn category has no
  // meaningful "distance to zero" (Syzygy reports dtz 0/null for draws),
  // so banding there would reject every variant regardless of quality.
  const decisive = canonical.category === 'win' || canonical.category === 'loss';
  if (decisive && canonical.dtz != null && tb.dtz != null) {
    const dtz = Math.abs(tb.dtz);
    const absCanonical = Math.abs(canonical.dtz) || 1;
    const lo = Math.min(absCanonical, Math.max(1, Math.floor(absCanonical * 0.4)));
    const hi = Math.ceil(absCanonical * 3);
    if (dtz < lo || dtz > hi) { log(`  reject (dtz ${dtz} outside [${lo},${hi}]): ${transform}`); return false; }
  }

  accepted.push({ fen, transform, dtz: tb.dtz });
  log(`  accept: ${transform} — ${fen} (dtz=${tb.dtz})`);
  return false;
}

/**
 * For pawnless positions (mating drills, K+R vs K+Q, etc.): translate the
 * whole board rigidly and apply the four reflections, plus small nudges of
 * each Black piece for extra coverage. A rigid translation/reflection
 * preserves exact relative geometry, so it's expected to keep the same
 * tablebase category and DTZ as the canonical position — this is verified
 * against the tablebase regardless, never assumed.
 */
export async function buildRigidVariants(canonicalFen, { target = 8, log = () => {}, maxAttempts = 60 } = {}) {
  const canonical = await tablebase(canonicalFen);
  if (!canonical) throw new Error(`canonical position not found in tablebase: ${canonicalFen}`);

  const [, sideToMove] = canonicalFen.split(' ');
  const grid = parsePlacement(canonicalFen);
  const accepted = [];
  const seen = new Set([canonicalFen.split(' ')[0]]);
  const state = { attempts: 0 };

  const reflections = [
    ['identity', grid],
    ['mirror-files', mirrorFiles(grid)],
    ['mirror-ranks', mirrorRanks(grid)],
    ['point-reflection', mirrorRanks(mirrorFiles(grid))],
  ];

  // Single-square nudges of a defending piece are cheap (a few calls) and,
  // for a fragile fortress/perpetual pattern, often the ONLY thing that
  // preserves the result — a full-board shift moves everything relative to
  // the board edge, but a fortress can depend on that exact distance. Try
  // nudges before the expensive full reflection x shift sweep below.
  for (const [square, piece] of Object.entries(grid)) {
    if (piece === piece.toUpperCase()) continue; // vary the defending (Black) side only
    for (const [df, dr] of NUDGE_DELTAS) {
      const g = nudge(grid, piece, df, dr);
      if (!g) continue;
      const done = await evaluateCandidate({
        grid: g, transform: `nudge-${piece}${square}-${df},${dr}`, sideToMove, seen, canonical, log, target, accepted, state, maxAttempts,
      });
      if (done) break;
    }
    if (accepted.length >= target || state.attempts >= maxAttempts) break;
  }

  // Try the smallest translations first — a small shift is far more likely
  // to preserve a result that depends on distance to the board edge (a
  // fortress or corner-drawing pattern) than a large one, so this finds
  // hits with many fewer tablebase calls than scanning df/dr in raw order.
  // Capped at distance 5 (not 7) so an unlucky fragile position that finds
  // nothing gives up in bounded time rather than exhausting the full board.
  if (accepted.length < target && state.attempts < maxAttempts) {
    const offsets = [];
    for (let df = -5; df <= 5; df++) {
      for (let dr = -5; dr <= 5; dr++) offsets.push([df, dr]);
    }
    offsets.sort((a, b) => Math.max(Math.abs(a[0]), Math.abs(a[1])) - Math.max(Math.abs(b[0]), Math.abs(b[1])));

    outer:
    for (const [label, reflected] of reflections) {
      for (const [df, dr] of offsets) {
        if (df === 0 && dr === 0 && label === 'identity') continue;
        const g = shiftBoard(reflected, df, dr);
        if (!g) continue;
        const transform = df || dr ? `${label}+shift-${df},${dr}` : label;
        const done = await evaluateCandidate({ grid: g, transform, sideToMove, seen, canonical, log, target, accepted, state, maxAttempts });
        if (done) break outer;
      }
    }
  }

  return accepted;
}

/**
 * For positions with a pawn where the learner may play either colour
 * (Short-Side Defence): same shift/mirror/nudge transforms as
 * variants.mjs's buildVariants, but preserving the canonical FEN's actual
 * side to move instead of hardcoding White, and matching the canonical
 * tablebase category instead of a fixed "win"/"draw" label.
 */
export async function buildPawnAnchoredVariants(canonicalFen, { target = 8, log = () => {} } = {}) {
  const canonical = await tablebase(canonicalFen);
  if (!canonical) throw new Error(`canonical position not found in tablebase: ${canonicalFen}`);

  const [, sideToMove] = canonicalFen.split(' ');
  const grid = parsePlacement(canonicalFen);
  const pawnEntry = Object.entries(grid).find(([, p]) => p.toLowerCase() === 'p');
  const whiteKingEntry = Object.entries(grid).find(([, p]) => p === 'K');
  if (!pawnEntry || !whiteKingEntry) throw new Error('canonical FEN missing a pawn or the white king');
  const protectedSquares = new Set([pawnEntry[0], whiteKingEntry[0]]);

  const accepted = [];
  const seen = new Set([canonicalFen.split(' ')[0]]);

  outer:
  for (const df of [-4, -3, -2, -1, 1, 2, 3, 4]) {
    const g = shiftBoard(grid, df, 0);
    if (!g) continue;
    const done = await evaluateCandidate({ grid: g, transform: `shift-files-${df > 0 ? '+' : ''}${df}`, sideToMove, seen, canonical, log, target, accepted });
    if (done) break outer;
  }

  if (accepted.length < target) {
    const mirrored = mirrorFiles(grid);
    const done = await evaluateCandidate({ grid: mirrored, transform: 'mirror-files', sideToMove, seen, canonical, log, target, accepted });
    if (!done) {
      for (const df of [-3, -2, -1, 1, 2, 3]) {
        const g = shiftBoard(mirrored, df, 0);
        if (!g) continue;
        const d2 = await evaluateCandidate({ grid: g, transform: `mirror-files+shift-${df > 0 ? '+' : ''}${df}`, sideToMove, seen, canonical, log, target, accepted });
        if (d2) break;
      }
    }
  }

  if (accepted.length < target) {
    for (const pieceKey of ['k', 'K', 'r', 'R', 'q', 'Q', 'b', 'B', 'n', 'N']) {
      if (!Object.values(grid).includes(pieceKey)) continue;
      if (protectedSquares.has(Object.entries(grid).find(([, p]) => p === pieceKey)?.[0])) continue;
      for (const [df, dr] of NUDGE_DELTAS) {
        const g = nudge(grid, pieceKey, df, dr, protectedSquares);
        if (!g) continue;
        const done = await evaluateCandidate({ grid: g, transform: `nudge-${pieceKey}-${df},${dr}`, sideToMove, seen, canonical, log, target, accepted });
        if (done) break;
      }
      if (accepted.length >= target) break;
    }
  }

  return accepted;
}
