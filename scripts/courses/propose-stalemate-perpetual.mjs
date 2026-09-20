#!/usr/bin/env node
/**
 * scripts/courses/propose-stalemate-perpetual.mjs
 *
 * Line-planning search for Stalemate and Perpetual Resources: K+R vs
 * K+Q, White has the lone rook against a queen — hopeless material,
 * but genuine draws exist via perpetual check or a fortress the queen
 * can't break. White is the defender here (rook side), matching the
 * "White = the side whose expectedResult is being taught" convention.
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

function buildFen({ rSq, qSq, wkSq, bkSq }) {
  const squares = new Set([rSq, qSq, wkSq, bkSq]);
  if (squares.size !== 4) return null;
  const grid = { [rSq]: 'R', [qSq]: 'q', [wkSq]: 'K', [bkSq]: 'k' };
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

const WK_SQUARES = ['a1', 'h1', 'a8', 'h8', 'a4', 'h4', 'a2', 'h2', 'a7', 'h7'];
const R_OFFSETS = [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [0, 2], [1, -1], [-1, 1]];
const BK_OFFSETS = [[2, 2], [-2, 2], [3, 1], [-3, 1], [2, -2], [4, 0], [0, 4], [3, 3], [-2, 3]];
const Q_OFFSETS = [[1, 1], [-1, 1], [2, 0], [0, 2], [-2, 0], [1, 2], [2, 1], [-1, 2], [3, 0]];

function* candidates() {
  for (const wkSq of WK_SQUARES) {
    const wkFile = FILES.indexOf(wkSq[0]);
    const wkRank = +wkSq[1];
    for (const [rdf, rdr] of R_OFFSETS) {
      const rSq = sqAt(wkFile + rdf, wkRank + rdr);
      if (!rSq) continue;
      for (const [bkdf, bkdr] of BK_OFFSETS) {
        const bkSq = sqAt(wkFile + bkdf, wkRank + bkdr);
        if (!bkSq) continue;
        for (const [qdf, qdr] of Q_OFFSETS) {
          const qSq = sqAt(wkFile + qdf, wkRank + qdr);
          if (!qSq) continue;
          const fen = buildFen({ rSq, qSq, wkSq, bkSq });
          if (fen) yield { fen, meta: { rSq, qSq, wkSq, bkSq } };
        }
      }
    }
  }
}

function describeCandidate(meta, tb) {
  return `White king ${meta.wkSq}, rook ${meta.rSq} vs queen ${meta.qSq}, king ${meta.bkSq} (${tb.category} for White)`;
}

async function main() {
  const ranker = makeRanker('/opt/homebrew/bin/stockfish', { multiPv: 6, depth: 14 });
  await ranker.ready;
  const { accepted, rejected, tried } = await searchLines({
    candidates: candidates(),
    expectedResult: 'draw',
    ranker,
    probePlies: 14,
    maxAccepted: 12,
    maxCandidatesTried: 5000,
    describeCandidate,
    courseTitle: 'Stalemate and Perpetual Resources',
    reportSlug: 'stalemate-perpetual',
  });
  ranker.quit();
  quitTablebase();
  process.stderr.write(`accepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
