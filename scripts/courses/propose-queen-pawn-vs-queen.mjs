#!/usr/bin/env node
/**
 * scripts/courses/propose-queen-pawn-vs-queen.mjs
 *
 * Line-planning search for Queen and Pawn vs Queen: K+Q+P vs K+Q, White
 * up the extra pawn. Notoriously drawish due to perpetual-check
 * resources even with an extra pawn — ships both outcomes.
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

function buildFen({ pawnFile, pawnRank, wqSq, bqSq, wkSq, bkSq }) {
  const pawnSq = FILES[pawnFile] + pawnRank;
  const squares = new Set([pawnSq, wqSq, bqSq, wkSq, bkSq]);
  if (squares.size !== 5) return null;
  const grid = { [pawnSq]: 'P', [wqSq]: 'Q', [bqSq]: 'q', [wkSq]: 'K', [bkSq]: 'k' };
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

const PAWN_FILES = [2, 3, 4, 5]; // c, d, e, f — avoid rook/knight pawn edge exceptions for this one
const PAWN_RANKS = [5, 6];
const WQ_OFFSETS = [[-2, 0], [2, 0], [0, -2], [-1, -1], [1, -1]];
const BQ_OFFSETS = [[0, 2], [0, 3], [-2, 2], [2, 2], [0, -3]];
const WK_OFFSETS = [[-1, -3], [1, -3], [-3, -1]];
const BK_OFFSETS = [[0, 3], [-1, 3], [1, 3]];

function* candidates() {
  for (const pawnFile of PAWN_FILES) {
    for (const pawnRank of PAWN_RANKS) {
      for (const [wqdf, wqdr] of WQ_OFFSETS) {
        const wqSq = sqAt(pawnFile + wqdf, pawnRank + wqdr);
        if (!wqSq) continue;
        for (const [bqdf, bqdr] of BQ_OFFSETS) {
          const bqSq = sqAt(pawnFile + bqdf, pawnRank + bqdr);
          if (!bqSq) continue;
          for (const [wkdf, wkdr] of WK_OFFSETS) {
            const wkSq = sqAt(pawnFile + wkdf, pawnRank + wkdr);
            if (!wkSq) continue;
            for (const [bkdf, bkdr] of BK_OFFSETS) {
              const bkSq = sqAt(pawnFile + bkdf, pawnRank + bkdr);
              if (!bkSq) continue;
              const fen = buildFen({ pawnFile, pawnRank, wqSq, bqSq, wkSq, bkSq });
              if (fen) yield { fen, meta: { pawnFile, pawnRank, wqSq, bqSq, wkSq, bkSq } };
            }
          }
        }
      }
    }
  }
}

function describeCandidate(meta, tb) {
  const fileLetter = FILES[meta.pawnFile];
  return `${fileLetter}${meta.pawnRank} pawn, queens ${meta.wqSq}/${meta.bqSq} (${tb.category})`;
}

async function run(expectedResult, reportSlug, maxAccepted) {
  const ranker = makeRanker('/opt/homebrew/bin/stockfish', { multiPv: 6, depth: 12 });
  await ranker.ready;
  const { accepted, rejected, tried } = await searchLines({
    candidates: candidates(),
    expectedResult,
    ranker,
    probePlies: 10,
    maxAccepted,
    maxCandidatesTried: 3000,
    minDtzForWin: 1,
    describeCandidate,
    courseTitle: `Queen and Pawn vs Queen (${expectedResult} lines)`,
    reportSlug,
  });
  ranker.quit();
  process.stderr.write(`${expectedResult.toUpperCase()}: accepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);
}

async function main() {
  await run('draw', 'queen-pawn-vs-queen-draw', 10);
  await run('win', 'queen-pawn-vs-queen-win', 10);
  quitTablebase();
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
