#!/usr/bin/env node
/**
 * scripts/courses/propose-rook-pawn-exception.mjs
 *
 * Line-planning search for The Rook Pawn Exception: K+P vs K with an
 * a-file (rook) pawn, where reaching the corner draws for the defender
 * even when the same king relationship would lose with a central pawn.
 * Ships both outcomes (defender reaches the corner in time = draw;
 * doesn't = win) so the contrast is visible within the course itself.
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

function buildFen({ pawnRank, wkSq, bkSq, turn }) {
  const pawnSq = 'a' + pawnRank;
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

const PAWN_RANKS = [2, 3, 4, 5, 6];
const TURNS = ['w', 'b'];
const WK_OFFSETS = [];
for (let df = 0; df <= 3; df++) for (let dr = -1; dr <= 3; dr++) if (!(df === 0 && dr === 0)) WK_OFFSETS.push([df, dr]);
const BK_OFFSETS = [];
for (let df = -1; df <= 4; df++) for (let dr = 0; dr <= 6; dr++) if (!(df === 0 && dr === 0)) BK_OFFSETS.push([df, dr]);

function* candidates() {
  for (const pawnRank of PAWN_RANKS) {
    for (const [wdf, wdr] of WK_OFFSETS) {
      const wkSq = sqAt(0 + wdf, pawnRank + wdr);
      if (!wkSq) continue;
      for (const [bdf, bdr] of BK_OFFSETS) {
        const bkSq = sqAt(0 + bdf, pawnRank + bdr);
        if (!bkSq) continue;
        for (const turn of TURNS) {
          const fen = buildFen({ pawnRank, wkSq, bkSq, turn });
          if (fen) yield { fen, meta: { pawnRank, wkSq, bkSq, turn } };
        }
      }
    }
  }
}

function describeCandidate(meta, tb) {
  const moverDesc = meta.turn === 'w' ? 'White to move' : 'Black to move';
  return `a${meta.pawnRank} pawn, king ${meta.wkSq} vs king ${meta.bkSq}, ${moverDesc} (${tb.category})`;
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
    courseTitle: `The Rook Pawn Exception (${expectedResult} lines)`,
    reportSlug,
  });
  ranker.quit();
  process.stderr.write(`${expectedResult.toUpperCase()}: accepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);
}

async function main() {
  await run('draw', 'rook-pawn-exception-draw', 15);
  await run('win', 'rook-pawn-exception-win', 10);
  quitTablebase();
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
