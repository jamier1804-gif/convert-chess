#!/usr/bin/env node
/**
 * scripts/courses/propose-rook-behind-passed-pawn.mjs
 *
 * Line-planning search for the Rook Behind the Passed Pawn course (White
 * has the pawn and the rook, win). Parameterizes: pawn file (all 8 —
 * this is a general principle, not pawn-type-exception-driven), pawn
 * rank (how far advanced), whether White's rook already sits behind the
 * pawn on its file (the baseline shape) or still has to get there, and
 * how the defending side tries to stop it — a cutoff rook on a file, or
 * just a bare defending king with nothing to fight back with.
 */

import { makeRanker } from './lib/stockfish.mjs';
import { searchLines } from './lib/lineSearch.mjs';

const FILES = 'abcdefgh';

function buildFen({ pawnFile, pawnRank, wrStyle, wkSq, defStyle, dkSq, drSq }) {
  const pawnSq = FILES[pawnFile] + pawnRank;
  const wrSq = wrStyle === 'behind'
    ? FILES[pawnFile] + Math.max(1, pawnRank - 2)
    : (pawnFile < 4 ? 'h' : 'a') + '1';
  const squares = new Set([pawnSq, wrSq, wkSq, dkSq]);
  if (defStyle === 'rook') squares.add(drSq);
  if (squares.size !== (defStyle === 'rook' ? 5 : 4)) return null;

  const grid = Object.create(null);
  grid[pawnSq] = 'P';
  grid[wrSq] = 'R';
  grid[wkSq] = 'K';
  grid[dkSq] = 'k';
  if (defStyle === 'rook') grid[drSq] = 'r';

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

const PAWN_FILES = [1, 3, 5, 6, 0, 7]; // b, d, f, g, a, h — spread across the board incl. rook pawns
const PAWN_RANKS = [4, 5, 6];
const WR_STYLES = ['behind', 'not-yet-behind'];
const DEF_STYLES = ['bare-king', 'rook'];

// Interleaved across pawn files so the candidate budget can't be
// exhausted entirely on the first file before ever trying the others.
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
  {
    for (const pawnRank of PAWN_RANKS) {
      for (const wrStyle of WR_STYLES) {
        for (const defStyle of DEF_STYLES) {
          // White king tucked out of the way, opposite side from the pawn.
          const wkFile = pawnFile < 4 ? 6 : 1;
          for (const wkRank of [1, 2]) {
            const wkSq = FILES[wkFile] + wkRank;
            for (const dkFile of [pawnFile < 4 ? 6 : 1, pawnFile < 4 ? 5 : 2]) {
              for (const dkRank of [4, 5, 6]) {
                const dkSq = FILES[dkFile] + dkRank;
                const drSq = defStyle === 'rook' ? (pawnFile < 4 ? 'h' : 'a') + '8' : null;
                const fen = buildFen({ pawnFile, pawnRank, wrStyle, wkSq, defStyle, dkSq, drSq });
                if (fen) yield { fen, meta: { pawnFile, pawnRank, wrStyle, defStyle, dkSq } };
              }
            }
          }
        }
      }
    }
  }
}

function describeCandidate(meta) {
  const fileLetter = FILES[meta.pawnFile];
  const rookDesc = meta.wrStyle === 'behind' ? 'rook already behind the pawn' : 'rook not yet behind — has to get there first';
  const defDesc = meta.defStyle === 'rook' ? 'a defending rook trying to cut the king off' : 'a bare defending king with nothing to fight back with';
  return `${fileLetter}-file, pawn on the ${meta.pawnRank} — ${rookDesc}, against ${defDesc}`;
}

async function main() {
  const ranker = makeRanker('/opt/homebrew/bin/stockfish', { multiPv: 16, depth: 12 });
  await ranker.ready;
  process.stderr.write('Stockfish ranker ready.\n');

  const { accepted, rejected, tried } = await searchLines({
    candidates: candidates(),
    expectedResult: 'win',
    ranker,
    probePlies: 12,
    maxAccepted: 20,
    maxCandidatesTried: 400,
    // This technique's positions legitimately start at dtz=1 very often
    // (pushing the pawn is always "progress," so dtz resets fast) — a low
    // starting dtz here does NOT mean a trivial position, unlike Lucena's
    // family where it usually does. Don't filter on it.
    minDtzForWin: 1,
    describeCandidate,
    courseTitle: 'Rook Behind the Passed Pawn',
    reportSlug: 'rook-behind-the-passed-pawn',
  });

  ranker.quit();
  process.stderr.write(`\nAccepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
