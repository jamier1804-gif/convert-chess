#!/usr/bin/env node
/**
 * scripts/courses/propose-bishop-vs-pawns.mjs
 *
 * Line-planning search for Bishop vs Pawns: K+B vs K+P — whether the
 * bishop can stop a lone passed pawn. Same three-outcome shape as
 * Knight vs Pawns (holds / wins / fails), with the bishop's square
 * colour swept explicitly since "wrong-coloured bishop can't even
 * blockade the queening square" is the headline idea here.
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

const PAWN_FILES = [0, 2, 4, 7];
const PAWN_RANKS = [2, 3, 4, 5];
const B_OFFSETS = [];
for (let df = -3; df <= 3; df++) for (let dr = -2; dr <= 4; dr++) if (!(df === 0 && dr === 0)) B_OFFSETS.push([df, dr]);
const WK_OFFSETS = [[0, -1], [1, -1], [-1, -1], [2, 0], [-2, 0]];
const BK_OFFSETS = [[0, -1], [-1, -1], [1, -1], [0, 1]];

function buildFen({ pawnFile, pawnRank, bSq, wkSq, bkSq, defenderIsWhite }) {
  const pawnSq = FILES[pawnFile] + pawnRank;
  const squares = new Set([pawnSq, bSq, wkSq, bkSq]);
  if (squares.size !== 4) return null;
  const grid = defenderIsWhite
    ? { [pawnSq]: 'p', [bSq]: 'B', [wkSq]: 'K', [bkSq]: 'k' }
    : { [pawnSq]: 'P', [bSq]: 'b', [wkSq]: 'K', [bkSq]: 'k' };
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

function* candidates(defenderIsWhite) {
  for (const pawnFile of PAWN_FILES) {
    for (const pawnRank of PAWN_RANKS) {
      for (const [bdf, bdr] of B_OFFSETS) {
        const bSq = sqAt(pawnFile + bdf, pawnRank + bdr);
        if (!bSq) continue;
        for (const [wkdf, wkdr] of WK_OFFSETS) {
          const wkSq = sqAt(pawnFile + wkdf, pawnRank + wkdr);
          if (!wkSq) continue;
          for (const [bkdf, bkdr] of BK_OFFSETS) {
            const bkSq = sqAt(pawnFile + bkdf, pawnRank + bkdr);
            if (!bkSq) continue;
            const fen = buildFen({ pawnFile, pawnRank, bSq, wkSq, bkSq, defenderIsWhite });
            if (fen) yield { fen, meta: { pawnFile, pawnRank, bSq, wkSq, bkSq } };
          }
        }
      }
    }
  }
}

async function run(expectedResult, reportSlug, maxAccepted, defenderIsWhite, describeCandidate) {
  const ranker = makeRanker('/opt/homebrew/bin/stockfish', { multiPv: 6, depth: 12 });
  await ranker.ready;
  const { accepted, rejected, tried } = await searchLines({
    candidates: candidates(defenderIsWhite),
    expectedResult,
    ranker,
    probePlies: 12,
    maxAccepted,
    maxCandidatesTried: 4000,
    minDtzForWin: 1,
    describeCandidate,
    courseTitle: `Bishop vs Pawns (${reportSlug})`,
    reportSlug,
  });
  ranker.quit();
  process.stderr.write(`${reportSlug}: accepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);
}

async function main() {
  await run('draw', 'bishop-vs-pawns-draw', 12, true,
    (meta, tb) => `Black ${FILES[meta.pawnFile]}${meta.pawnRank} pawn, White bishop on ${meta.bSq} (${tb.category} for White)`);
  await run('win', 'bishop-vs-pawns-win', 12, true,
    (meta, tb) => `Black ${FILES[meta.pawnFile]}${meta.pawnRank} pawn, White bishop on ${meta.bSq} wins it (${tb.category} for White)`);
  await run('win', 'bishop-vs-pawns-fails', 10, false,
    (meta, tb) => `White ${FILES[meta.pawnFile]}${meta.pawnRank} pawn queens despite the defending bishop on ${meta.bSq} (${tb.category} for White)`);
  quitTablebase();
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
