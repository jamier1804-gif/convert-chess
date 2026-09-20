#!/usr/bin/env node
/**
 * scripts/courses/propose-philidor.mjs
 *
 * Line-planning search for the Philidor Position course (White defends,
 * draw). Parameterizes: pawn file (b..g central, plus a/h rook-pawn
 * separately), pawn rank (4/5/6 — before vs at the critical moment where
 * the defense switches from 3rd-rank holding to behind-pawn checks),
 * whether the defending king has already reached the queening square or
 * is still one step away, and where the defending rook starts (the ready
 * 3rd-rank square vs a back-rank square it has to scramble from — the
 * common "wrong rank" mistake-adjacent setup).
 */

import { makeRanker } from './lib/stockfish.mjs';
import { searchLines } from './lib/lineSearch.mjs';

const FILES = 'abcdefgh';

function buildFen({ pawnFile, pawnRank, kingApproach, wrSq, brSq }) {
  const pawnSq = FILES[pawnFile] + pawnRank;
  // The attacking king escorts from BEHIND its own pawn (the realistic
  // shape, and the only one that can't collide/adjacency-clash with the
  // defending king sitting on the queening square a few ranks ahead) —
  // not glued one square in front, which for an advanced pawn puts it
  // illegally adjacent to a defending king already on the 7th/8th.
  const bkRank = Math.max(1, pawnRank - 1);
  const bkSq = FILES[pawnFile] + bkRank;
  const wkSq = FILES[pawnFile] + (kingApproach === 'arrived' ? 8 : 7);
  const squares = new Set([pawnSq, bkSq, wkSq, wrSq, brSq]);
  if (squares.size !== 5) return null;

  const grid = Object.create(null);
  grid[pawnSq] = 'p';
  grid[bkSq] = 'k';
  grid[wkSq] = 'K';
  grid[wrSq] = 'R';
  grid[brSq] = 'r';

  const rows = [];
  for (let r = 8; r >= 1; r--) {
    let row = '';
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const sq = FILES[f] + r;
      const p = grid[sq];
      if (p) { if (empty) { row += empty; empty = 0; } row += p; } else empty++;
    }
    if (empty) row += empty;
    rows.push(row);
  }
  return `${rows.join('/')} w - - 0 1`;
}

const PAWN_FILES = [4, 3, 2, 5, 1, 6]; // e, d, c, f, b, g — center-ish first
const PAWN_RANKS = [5, 4, 6];
const KING_APPROACH = ['arrived', 'approaching'];

function wrStyles(pawnFile) {
  const far = pawnFile < 4 ? 'g' : 'b';
  const near = pawnFile < 4 ? 'h' : 'a';
  return [
    { id: 'third-rank-far', sq: far + '3' },
    { id: 'third-rank-near', sq: near + '3' },
    { id: 'back-rank', sq: near + '1' },
  ];
}
function brStyles(pawnFile) {
  const opp = pawnFile < 4 ? 'a' : 'h';
  return [
    { id: 'far-corner', sq: opp + '8' },
    { id: 'far-corner-low', sq: opp + '1' },
  ];
}

function* candidates() {
  for (const pawnFile of PAWN_FILES) {
    for (const pawnRank of PAWN_RANKS) {
      for (const kingApproach of KING_APPROACH) {
        for (const wr of wrStyles(pawnFile)) {
          for (const br of brStyles(pawnFile)) {
            const fen = buildFen({ pawnFile, pawnRank, kingApproach, wrSq: wr.sq, brSq: br.sq });
            if (fen) yield { fen, meta: { pawnFile, pawnRank, kingApproach, wrStyle: wr.id, brStyle: br.id } };
          }
        }
      }
    }
  }
}

function describeCandidate(meta) {
  const fileLetter = FILES[meta.pawnFile];
  const rankDesc = meta.pawnRank === 6 ? 'pawn already on the 6th (critical moment)' : meta.pawnRank === 4 ? 'pawn still on the 4th (early)' : 'pawn on the 5th (typical)';
  const kingDesc = meta.kingApproach === 'arrived' ? 'defending king already on the queening square' : 'defending king one step from the queening square';
  const rookDesc = meta.wrStyle === 'back-rank' ? 'defending rook starts on the back rank (has to scramble to the 3rd)' : 'defending rook already on the 3rd rank';
  return `${fileLetter}-file — ${rankDesc}, ${kingDesc}, ${rookDesc}`;
}

async function main() {
  const ranker = makeRanker('/opt/homebrew/bin/stockfish', { multiPv: 16, depth: 12 });
  await ranker.ready;
  process.stderr.write('Stockfish ranker ready.\n');

  const { accepted, rejected, tried } = await searchLines({
    candidates: candidates(),
    expectedResult: 'draw',
    ranker,
    probePlies: 12,
    maxAccepted: 20,
    maxCandidatesTried: 300,
    describeCandidate,
    courseTitle: 'Philidor Position',
    reportSlug: 'philidor-position',
  });

  ranker.quit();
  process.stderr.write(`\nAccepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);
  process.stderr.write('Wrote scripts/courses/reports/philidor-position-lines-review.md\n');
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
