#!/usr/bin/env node
/**
 * scripts/courses/propose-rook-vs-knight.mjs
 *
 * Line-planning search for Rook vs Knight: K+R vs K+N, White has the
 * rook. Usually a draw as long as the knight stays close to its own
 * king; if it gets separated/cut off, it can be trapped and won.
 * Ships both outcomes.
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

function buildFen({ rSq, nSq, wkSq, bkSq }) {
  const squares = new Set([rSq, nSq, wkSq, bkSq]);
  if (squares.size !== 4) return null;
  const grid = { [rSq]: 'R', [nSq]: 'n', [wkSq]: 'K', [bkSq]: 'k' };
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

const BK_SQUARES = ['d5', 'e5', 'e4', 'd4'];
// "Close" knight offsets (near its own king, should draw) vs "far"
// offsets (separated, should be more losable).
const N_OFFSETS_CLOSE = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]];
const N_OFFSETS_FAR = [[3, 3], [-3, 3], [3, -3], [-3, -3], [4, 0], [-4, 0]];
const WK_OFFSETS = [[3, 0], [-3, 0], [0, 3], [0, -3]];
const R_OFFSETS = [[1, 4], [-1, 4], [2, -4], [-2, -4]];

function* candidates(nOffsets) {
  for (const bkSq of BK_SQUARES) {
    const bkFile = FILES.indexOf(bkSq[0]);
    const bkRank = +bkSq[1];
    for (const [ndf, ndr] of nOffsets) {
      const nSq = sqAt(bkFile + ndf, bkRank + ndr);
      if (!nSq) continue;
      for (const [wkdf, wkdr] of WK_OFFSETS) {
        const wkSq = sqAt(bkFile + wkdf, bkRank + wkdr);
        if (!wkSq) continue;
        for (const [rdf, rdr] of R_OFFSETS) {
          const rSq = sqAt(bkFile + rdf, bkRank + rdr);
          if (!rSq) continue;
          const fen = buildFen({ rSq, nSq, wkSq, bkSq });
          if (fen) yield { fen, meta: { rSq, nSq, wkSq, bkSq } };
        }
      }
    }
  }
}

function describeCandidate(meta, tb) {
  return `king ${meta.bkSq}, knight ${meta.nSq}, White king ${meta.wkSq}, rook ${meta.rSq} (${tb.category} for White)`;
}

async function run(expectedResult, reportSlug, maxAccepted, nOffsets) {
  const ranker = makeRanker('/opt/homebrew/bin/stockfish', { multiPv: 6, depth: 12 });
  await ranker.ready;
  const { accepted, rejected, tried } = await searchLines({
    candidates: candidates(nOffsets),
    expectedResult,
    ranker,
    probePlies: 12,
    maxAccepted,
    maxCandidatesTried: 3000,
    minDtzForWin: 1,
    describeCandidate,
    courseTitle: `Rook vs Knight (${expectedResult} lines)`,
    reportSlug,
  });
  ranker.quit();
  process.stderr.write(`${expectedResult.toUpperCase()}: accepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);
}

async function main() {
  await run('draw', 'rook-vs-knight-draw', 10, N_OFFSETS_CLOSE);
  await run('win', 'rook-vs-knight-win', 10, N_OFFSETS_FAR);
  quitTablebase();
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
