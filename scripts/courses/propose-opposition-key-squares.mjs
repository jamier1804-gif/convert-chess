#!/usr/bin/env node
/**
 * scripts/courses/propose-opposition-key-squares.mjs
 *
 * Line-planning search for Opposition and Key Squares (White = the side
 * pushing the pawn, win or draw depending on whether it can reach a key
 * square with the right side to move). Pure K+P vs K — local Syzygy WDL
 * covers this completely (3 men).
 *
 * Parameterizes: pawn file/rank, the attacking king's square at a range
 * of distances from the pawn, the defending king's square in front of
 * it, and — critically for this topic — which side is to move, since
 * opposition is entirely about parity.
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

const PAWN_FILES = [4, 3, 5, 2]; // e, d, f, c — central
const PAWN_RANKS = [3, 4, 5];

// Attacking king offsets relative to the pawn (df, dr) — a spread of
// distances that includes genuine key-square hits and misses.
const WK_OFFSETS = [
  [0, 1], [0, 2], [-1, 1], [1, 1], [-1, 2], [1, 2], [0, 3], [-1, 0], [1, 0],
];
// Defending king offsets relative to the pawn, always somewhere ahead of it.
const BK_OFFSETS = [
  [0, 2], [0, 3], [0, 4], [-1, 3], [1, 3], [0, 1],
];
const TURNS = ['w', 'b'];

function* candidates() {
  for (const pawnFile of PAWN_FILES) {
    for (const pawnRank of PAWN_RANKS) {
      for (const [wdf, wdr] of WK_OFFSETS) {
        const wkSq = sqAt(pawnFile + wdf, pawnRank + wdr);
        if (!wkSq) continue;
        for (const [bdf, bdr] of BK_OFFSETS) {
          const bkSq = sqAt(pawnFile + bdf, pawnRank + bdr);
          if (!bkSq) continue;
          for (const turn of TURNS) {
            const fen = buildFen({ pawnFile, pawnRank, wkSq, bkSq, turn });
            if (fen) yield { fen, meta: { pawnFile, pawnRank, wkSq, bkSq, turn } };
          }
        }
      }
    }
  }
}

function describeCandidate(meta, tb) {
  const fileLetter = FILES[meta.pawnFile];
  const moverDesc = meta.turn === 'w' ? 'White to move' : 'Black to move';
  return `${fileLetter}${meta.pawnRank} pawn, king ${meta.wkSq} vs king ${meta.bkSq}, ${moverDesc} (${tb.category})`;
}

async function main() {
  const ranker = makeRanker('/opt/homebrew/bin/stockfish', { multiPv: 8, depth: 14 });
  await ranker.ready;
  process.stderr.write('Ranker ready (local Syzygy backend).\n');

  const { accepted, rejected, tried } = await searchLines({
    candidates: candidates(),
    expectedResult: 'win',
    ranker,
    probePlies: 10,
    maxAccepted: 30,
    maxCandidatesTried: 2000,
    minDtzForWin: 1,
    describeCandidate,
    courseTitle: 'Opposition and Key Squares (win lines)',
    reportSlug: 'opposition-key-squares-win',
  });
  process.stderr.write(`\nWIN: accepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);

  const drawResult = await searchLines({
    candidates: candidates(),
    expectedResult: 'draw',
    ranker,
    probePlies: 10,
    maxAccepted: 20,
    maxCandidatesTried: 2000,
    describeCandidate,
    courseTitle: 'Opposition and Key Squares (draw lines — missed the key square)',
    reportSlug: 'opposition-key-squares-draw',
  });
  process.stderr.write(`DRAW: accepted ${drawResult.accepted.length} / tried ${drawResult.tried} / rejected ${drawResult.rejected.length}\n`);

  ranker.quit();
  quitTablebase();
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
