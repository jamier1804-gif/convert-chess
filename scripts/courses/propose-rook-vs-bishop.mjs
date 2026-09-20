#!/usr/bin/env node
/**
 * scripts/courses/propose-rook-vs-bishop.mjs
 *
 * Line-planning search for Rook vs Bishop: K+R vs K+B, White has the
 * rook. Usually a draw (the bishop holds), but the defending king can
 * fall into a losing "wrong corner" trap — a corner the bishop can't
 * control, where it gets mated by the rook and king. Ships both
 * outcomes.
 */

import { setTablebaseBackend, quitTablebase } from './lib/tablebase.mjs';
import { makeRanker } from './lib/stockfish.mjs';
import { searchLines } from './lib/lineSearch.mjs';

setTablebaseBackend('local');

const FILES = 'abcdefgh';

function sqAt(file, rank) {
  if (file < 0 || file > 7 || rank < 1 || rank > 8) return null;
  return FILES[file] + rank;
}

function buildFen({ rSq, bSq, wkSq, bkSq }) {
  const squares = new Set([rSq, bSq, wkSq, bkSq]);
  if (squares.size !== 4) return null;
  const grid = { [rSq]: 'R', [bSq]: 'b', [wkSq]: 'K', [bkSq]: 'k' };
  const rows = [];
  for (let r = 8; r >= 1; r--) {
    let row = '', empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = grid[FILES[f] + r];
      if (p) { if (empty) { row += empty; empty = 0; } row += p; } else empty++;
    }
    if (empty) row += empty;
    rows.push(row);
  }
  return `${rows.join('/')} w - - 0 1`;
}

// Defending king corners: h8 is a light square (bishop's own colour if
// the bishop is light — controllable, safe); a8 is dark (if the bishop
// is light, this is the WRONG corner — the trap).
const CORNERS = ['a8', 'h8', 'a1', 'h1'];
const B_OFFSETS = [[0, -1], [1, -1], [-1, -1], [0, -2], [1, 0], [-1, 0]];
const R_SQUARES_BY_CORNER = {
  a8: ['a1', 'h1', 'd4', 'e4'],
  h8: ['h1', 'a1', 'd4', 'e4'],
  a1: ['a8', 'h8', 'd5', 'e5'],
  h1: ['h8', 'a8', 'd5', 'e5'],
};
const WK_OFFSETS_BY_CORNER = {
  a8: [[1, -1], [2, -2], [1, -2]],
  h8: [[-1, -1], [-2, -2], [-1, -2]],
  a1: [[1, 1], [2, 2], [1, 2]],
  h1: [[-1, 1], [-2, 2], [-1, 2]],
};

function* candidates() {
  for (const bkSq of CORNERS) {
    const bkFile = FILES.indexOf(bkSq[0]);
    const bkRank = +bkSq[1];
    for (const [bdf, bdr] of B_OFFSETS) {
      const bSq = sqAt(bkFile + bdf, bkRank + bdr);
      if (!bSq) continue;
      for (const rSq of R_SQUARES_BY_CORNER[bkSq]) {
        for (const [wkdf, wkdr] of WK_OFFSETS_BY_CORNER[bkSq]) {
          const wkSq = sqAt(bkFile + wkdf, bkRank + wkdr);
          if (!wkSq) continue;
          const fen = buildFen({ rSq, bSq, wkSq, bkSq });
          if (fen) yield { fen, meta: { rSq, bSq, wkSq, bkSq } };
        }
      }
    }
  }
}

function describeCandidate(meta, tb) {
  return `defending king in the ${meta.bkSq} corner, bishop ${meta.bSq}, rook ${meta.rSq} (${tb.category} for White)`;
}

async function run(expectedResult, reportSlug, maxAccepted) {
  const ranker = makeRanker('/opt/homebrew/bin/stockfish', { multiPv: 6, depth: 12 });
  await ranker.ready;
  const { accepted, rejected, tried } = await searchLines({
    candidates: candidates(),
    expectedResult,
    ranker,
    probePlies: 12,
    maxAccepted,
    maxCandidatesTried: 3000,
    minDtzForWin: 1,
    describeCandidate,
    courseTitle: `Rook vs Bishop (${expectedResult} lines)`,
    reportSlug,
  });
  ranker.quit();
  process.stderr.write(`${expectedResult.toUpperCase()}: accepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);
}

async function main() {
  await run('draw', 'rook-vs-bishop-draw', 10);
  await run('win', 'rook-vs-bishop-win', 10);
  quitTablebase();
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
