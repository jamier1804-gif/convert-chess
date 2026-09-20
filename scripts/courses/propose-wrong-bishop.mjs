#!/usr/bin/env node
/**
 * scripts/courses/propose-wrong-bishop.mjs
 *
 * Line-planning search for the Wrong-Coloured Bishop (K+B+P vs K, rook
 * pawn only). Ships both outcomes: bishop doesn't control the queening
 * square (wrong colour) = draw once the defending king reaches the
 * corner, bishop does control it (right colour) = win. Local Syzygy
 * covers this fully (4 men).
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

// Light squares: (file index + rank) is odd (a1 = 0+1 = 1, odd = dark
// actually — verify with chess.js convention separately; doesn't matter
// for search purposes, we just need SOME fixed square per colour class,
// and both classes appear across our sweep of bishop squares anyway).
function buildFen({ pawnFile, pawnRank, bSq, wkSq, bkSq }) {
  const pawnSq = FILES[pawnFile] + pawnRank;
  const squares = new Set([pawnSq, bSq, wkSq, bkSq]);
  if (squares.size !== 4) return null;
  const grid = { [pawnSq]: 'P', [bSq]: 'B', [wkSq]: 'K', [bkSq]: 'k' };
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

const PAWN_RANKS = [3, 4, 5, 6];
const B_SQUARES = ['c1', 'd2', 'e3', 'f4', 'g5', 'h6', 'b2', 'a3']; // mix of both colours
const WK_OFFSETS = [];
for (let df = -1; df <= 3; df++) for (let dr = -2; dr <= 2; dr++) if (!(df === 0 && dr === 0)) WK_OFFSETS.push([df, dr]);
const BK_OFFSETS = [];
for (let df = -1; df <= 3; df++) for (let dr = 0; dr <= 6; dr++) if (!(df === 0 && dr === 0)) BK_OFFSETS.push([df, dr]);

function* candidates() {
  for (const pawnRank of PAWN_RANKS) {
    for (const bSq of B_SQUARES) {
      for (const [wdf, wdr] of WK_OFFSETS) {
        const wkSq = sqAt(0 + wdf, pawnRank + wdr);
        if (!wkSq) continue;
        for (const [bdf, bdr] of BK_OFFSETS) {
          const bkSq = sqAt(0 + bdf, pawnRank + bdr);
          if (!bkSq) continue;
          const fen = buildFen({ pawnFile: 0, pawnRank, bSq, wkSq, bkSq });
          if (fen) yield { fen, meta: { pawnRank, bSq, wkSq, bkSq } };
        }
      }
    }
  }
}

function describeCandidate(meta, tb) {
  return `a${meta.pawnRank} pawn, bishop on ${meta.bSq}, king ${meta.wkSq} vs king ${meta.bkSq} (${tb.category})`;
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
    maxCandidatesTried: 4000,
    minDtzForWin: 1,
    describeCandidate,
    courseTitle: `Wrong-Coloured Bishop (${expectedResult} lines)`,
    reportSlug,
  });
  ranker.quit();
  process.stderr.write(`${expectedResult.toUpperCase()}: accepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);
}

async function main() {
  await run('draw', 'wrong-bishop-draw', 12);
  await run('win', 'wrong-bishop-win', 10);
  quitTablebase();
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
