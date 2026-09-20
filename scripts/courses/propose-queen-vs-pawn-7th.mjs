#!/usr/bin/env node
/**
 * scripts/courses/propose-queen-vs-pawn-7th.mjs
 *
 * Line-planning search for Queen vs Pawn on the 7th: K+Q vs K+P, pawn
 * one square from queening. Central/knight-file pawns always lose to
 * the queen; rook-pawn and bishop-pawn cases can be a real draw via
 * stalemate tricks if the defending king is correctly placed and the
 * attacking king is too far to help in time — the contrast this course
 * is built around. Local Syzygy covers this fully (4 men).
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

function buildFen({ pawnFile, qSq, wkSq, bkSq }) {
  const pawnSq = FILES[pawnFile] + 2; // Black pawn on the 2nd rank (its own "7th")
  const squares = new Set([pawnSq, qSq, wkSq, bkSq]);
  if (squares.size !== 4) return null;
  const grid = { [pawnSq]: 'p', [qSq]: 'Q', [wkSq]: 'K', [bkSq]: 'k' };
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

const PAWN_FILES = [0, 1, 3, 4]; // a, b, d, e — a rook pawn, a bishop pawn, and two "always wins" files
const Q_SQUARES = ['d5', 'e4', 'g4', 'h5', 'c3'];
const BK_SQUARES_BY_FILE = {
  0: ['a1', 'b1', 'c2', 'b2'], // near the corner (drawing zone) vs a bit off it
  1: ['b1', 'a1', 'c1', 'c2'],
  3: ['d1', 'c1', 'e1'],
  4: ['e1', 'd1', 'f1'],
};
const WK_OFFSETS = [[0, 5], [0, 6], [1, 5], [-1, 5], [3, 2], [-3, 2]];

// Interleaved across pawn files so the budget can't be exhausted on
// the first file (a) before b/d/e are ever tried.
function* candidates() {
  const perFile = {};
  for (const pawnFile of PAWN_FILES) perFile[pawnFile] = [...genForFile(pawnFile)];
  const maxLen = Math.max(...PAWN_FILES.map((f) => perFile[f].length));
  for (let i = 0; i < maxLen; i++) {
    for (const pawnFile of PAWN_FILES) {
      if (perFile[pawnFile][i]) yield perFile[pawnFile][i];
    }
  }
}

function* genForFile(pawnFile) {
  for (const bkSq of BK_SQUARES_BY_FILE[pawnFile]) {
    for (const [wdf, wdr] of WK_OFFSETS) {
      const wkSq = sqAt(pawnFile + wdf, 2 + wdr);
      if (!wkSq) continue;
      for (const qSq of Q_SQUARES) {
        const fen = buildFen({ pawnFile, qSq, wkSq, bkSq });
        if (fen) yield { fen, meta: { pawnFile, qSq, wkSq, bkSq } };
      }
    }
  }
}

function describeCandidate(meta, tb) {
  const fileLetter = FILES[meta.pawnFile];
  return `${fileLetter}2 pawn, defending king ${meta.bkSq}, White king ${meta.wkSq}, queen ${meta.qSq} (${tb.category} for White)`;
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
    courseTitle: `Queen vs Pawn on the 7th (${expectedResult} lines)`,
    reportSlug,
  });
  ranker.quit();
  process.stderr.write(`${expectedResult.toUpperCase()}: accepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);
}

async function main() {
  await run('win', 'queen-vs-pawn-7th-win', 10);
  await run('draw', 'queen-vs-pawn-7th-draw', 8);
  quitTablebase();
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
