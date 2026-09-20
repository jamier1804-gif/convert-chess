#!/usr/bin/env node
/**
 * scripts/courses/propose-square-of-the-pawn.mjs
 *
 * Line-planning search for The Square of the Pawn (White = the side
 * pushing a passed pawn with its own king too far away to help — this
 * is a pure race between the pawn and the lone defending king). The
 * attacking king is always parked in a distant corner so it genuinely
 * doesn't affect the result; only the defending king's position and
 * whose move it is decide whether it catches the pawn.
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

function buildFen({ pawnFile, pawnRank, wkSq, bkSq, turn }) {
  const pawnSq = FILES[pawnFile] + pawnRank;
  const squares = new Set([pawnSq, wkSq, bkSq]);
  if (squares.size !== 3) return null;
  const grid = { [pawnSq]: 'P', [wkSq]: 'K', [bkSq]: 'k' };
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
  return `${rows.join('/')} ${turn} - - 0 1`;
}

const PAWN_FILES = [1, 3, 4, 6]; // b, d, e, g — spread, avoiding pure corners
const PAWN_RANKS = [2, 3, 4, 5];
const TURNS = ['w', 'b'];

// Defending king offsets relative to the pawn, wide spread to land both
// inside and outside the square.
const BK_OFFSETS = [];
for (let df = -5; df <= 5; df++) {
  for (let dr = -1; dr <= 6; dr++) {
    if (df === 0 && dr === 0) continue;
    BK_OFFSETS.push([df, dr]);
  }
}

function* candidates() {
  for (const pawnFile of PAWN_FILES) {
    for (const pawnRank of PAWN_RANKS) {
      // Attacking king in the far corner, opposite file-side from the pawn.
      const wkFile = pawnFile < 4 ? 7 : 0;
      const wkSq = FILES[wkFile] + 1;
      for (const [dbf, dbr] of BK_OFFSETS) {
        const bkSq = sqAt(pawnFile + dbf, pawnRank + dbr);
        if (!bkSq) continue;
        for (const turn of TURNS) {
          const fen = buildFen({ pawnFile, pawnRank, wkSq, bkSq, turn });
          if (fen) yield { fen, meta: { pawnFile, pawnRank, wkSq, bkSq, turn } };
        }
      }
    }
  }
}

function describeCandidate(meta, tb) {
  const fileLetter = FILES[meta.pawnFile];
  const moverDesc = meta.turn === 'w' ? 'White to move' : 'Black to move';
  return `${fileLetter}${meta.pawnRank} pawn, defending king on ${meta.bkSq}, ${moverDesc} (${tb.category})`;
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
    courseTitle: `The Square of the Pawn (${expectedResult} lines)`,
    reportSlug,
  });
  ranker.quit();
  process.stderr.write(`${expectedResult.toUpperCase()}: accepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);
}

async function main() {
  await run('win', 'square-of-the-pawn-win', 15);
  await run('draw', 'square-of-the-pawn-draw', 15);
  quitTablebase();
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
