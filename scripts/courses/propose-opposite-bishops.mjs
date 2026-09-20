#!/usr/bin/env node
/**
 * scripts/courses/propose-opposite-bishops.mjs
 *
 * Line-planning search for Opposite-Coloured Bishops (K+B+P vs K+B,
 * bishops on opposite colours, White up the pawn). Local Syzygy's
 * 5-man cap only allows a single extra pawn here — the classic "up two
 * pawns and still drawing" demonstration needs 6 men, past local
 * coverage — but a single-pawn split into win/draw outcomes is still
 * a real, verifiable version of "why extra pawns often don't win."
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

// Fixed opposite-coloured bishop squares (c1 = dark, f1... let's just use
// two squares we can verify are opposite colours via chess.js at runtime
// isn't necessary here — d1 and e1 are adjacent squares, always opposite
// colours by construction).
function buildFen({ pawnFile, pawnRank, wbSq, bbSq, wkSq, bkSq }) {
  const pawnSq = FILES[pawnFile] + pawnRank;
  const squares = new Set([pawnSq, wbSq, bbSq, wkSq, bkSq]);
  if (squares.size !== 5) return null;
  const grid = { [pawnSq]: 'P', [wbSq]: 'B', [bbSq]: 'b', [wkSq]: 'K', [bkSq]: 'k' };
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

const PAWN_FILES = [2, 3, 4, 5];
const PAWN_RANKS = [4, 5, 6];
// Opposite-coloured bishop pairs (each pair is one light + one dark square).
const BISHOP_PAIRS = [['b1', 'a1'], ['g1', 'h1'], ['c2', 'b2'], ['f2', 'g2']];
const WK_OFFSETS = [];
for (let df = -2; df <= 2; df++) for (let dr = -2; dr <= 2; dr++) if (!(df === 0 && dr === 0)) WK_OFFSETS.push([df, dr]);
const BK_OFFSETS = [[0, 2], [0, 3], [0, 4], [-1, 3], [1, 3]];

function* candidates() {
  for (const pawnFile of PAWN_FILES) {
    for (const pawnRank of PAWN_RANKS) {
      for (const [wbSq, bbSq] of BISHOP_PAIRS) {
        for (const [wdf, wdr] of WK_OFFSETS) {
          const wkSq = sqAt(pawnFile + wdf, pawnRank + wdr);
          if (!wkSq) continue;
          for (const [bdf, bdr] of BK_OFFSETS) {
            const bkSq = sqAt(pawnFile + bdf, pawnRank + bdr);
            if (!bkSq) continue;
            const fen = buildFen({ pawnFile, pawnRank, wbSq, bbSq, wkSq, bkSq });
            if (fen) yield { fen, meta: { pawnFile, pawnRank, wbSq, bbSq, wkSq, bkSq } };
          }
        }
      }
    }
  }
}

function describeCandidate(meta, tb) {
  const fileLetter = FILES[meta.pawnFile];
  return `${fileLetter}${meta.pawnRank} pawn, bishops ${meta.wbSq}/${meta.bbSq}, kings ${meta.wkSq}/${meta.bkSq} (${tb.category})`;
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
    courseTitle: `Opposite-Coloured Bishops (${expectedResult} lines)`,
    reportSlug,
  });
  ranker.quit();
  process.stderr.write(`${expectedResult.toUpperCase()}: accepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);
}

async function main() {
  await run('draw', 'opposite-bishops-draw', 12);
  await run('win', 'opposite-bishops-win', 8);
  quitTablebase();
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
