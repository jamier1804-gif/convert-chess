#!/usr/bin/env node
/**
 * scripts/courses/propose-vancura.mjs
 *
 * Line-planning search for the Vancura Defense course (White defends,
 * draw). Vancura specifically excludes rook pawns (a/h) — the technique
 * needs the defending rook to have room to check from the side, which a
 * rook pawn's edge-of-board geometry removes. Parameterizes: pawn file
 * (b..g), pawn rank (5/6/7 — how far advanced, since the defense's
 * "shielding" phase only starts once the attacker is forced to block),
 * defending king corner (near vs far from the pawn), and whether the
 * attacking rook has already been forced in front of the pawn to shield
 * it from side-checks or is still free to cut the defending king off.
 */

import { makeRanker } from './lib/stockfish.mjs';
import { searchLines } from './lib/lineSearch.mjs';

const FILES = 'abcdefgh';

function buildFen({ pawnFile, pawnRank, wrSq, wkSq, brStyle }) {
  const pawnSq = FILES[pawnFile] + pawnRank;
  const bkRank = Math.max(1, pawnRank - 1);
  const bkSq = FILES[pawnFile] + bkRank;
  const brSq = brStyle === 'shielding'
    ? FILES[pawnFile] + Math.min(8, pawnRank + 1)
    : (pawnFile < 4 ? 'a' : 'h') + '1';
  const squares = new Set([pawnSq, bkSq, wrSq, wkSq, brSq]);
  if (squares.size !== 5) return null;

  const grid = Object.create(null);
  grid[pawnSq] = 'p';
  grid[bkSq] = 'k';
  grid[wrSq] = 'R';
  grid[wkSq] = 'K';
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

const PAWN_FILES = [4, 3, 2, 5, 1, 6]; // e, d, c, f, b, g (never a/h — rook pawns excluded)
const PAWN_RANKS = [6, 5, 7];

function wkStyles(pawnFile) {
  const near = pawnFile < 4 ? 'a' : 'h';
  const far = pawnFile < 4 ? 'h' : 'a';
  return [
    { id: 'near-corner', sq: near + '1' },
    { id: 'far-corner', sq: far + '1' },
  ];
}
function wrRankStyles(pawnRank) {
  // Defending rook attacks from the side, on the pawn's own rank (the
  // classic Vancura shape) or one rank removed.
  return [pawnRank, Math.max(1, pawnRank - 2)];
}

function* candidates() {
  for (const pawnFile of PAWN_FILES) {
    for (const pawnRank of PAWN_RANKS) {
      for (const wk of wkStyles(pawnFile)) {
        for (const wrRank of wrRankStyles(pawnRank)) {
          for (const brStyle of ['cutting', 'shielding']) {
            const wrFile = pawnFile < 4 ? 'g' : 'b';
            const wrSq = wrFile + wrRank;
            const fen = buildFen({ pawnFile, pawnRank, wrSq, wkSq: wk.sq, brStyle });
            if (fen) yield { fen, meta: { pawnFile, pawnRank, wkStyle: wk.id, wrRank, brStyle } };
          }
        }
      }
    }
  }
}

function describeCandidate(meta) {
  const fileLetter = FILES[meta.pawnFile];
  const rankDesc = meta.pawnRank === 7 ? 'pawn on the 7th (about to queen)' : meta.pawnRank === 5 ? 'pawn on the 5th (earlier)' : 'pawn on the 6th (typical)';
  const rookDesc = meta.brStyle === 'shielding' ? 'attacking rook already forced in front to shield it' : 'attacking rook still free, cutting the defending king off';
  return `${fileLetter}-file — ${rankDesc}, ${rookDesc}, defending king in the ${meta.wkStyle.replace('-', ' ')}`;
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
    courseTitle: 'Vancura Defense',
    reportSlug: 'vancura-position',
  });

  ranker.quit();
  process.stderr.write(`\nAccepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
