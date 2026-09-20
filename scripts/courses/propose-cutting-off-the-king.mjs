#!/usr/bin/env node
/**
 * scripts/courses/propose-cutting-off-the-king.mjs
 *
 * Line-planning search for the Cutting Off the King course (White has
 * the pawn and the rook, win). Parameterizes: cutoff orientation (file
 * vs rank), pawn file/rank, how many files/ranks the enemy king is cut
 * off by, and whether the defending side has a rook of its own to fight
 * back with or is bare.
 */

import { makeRanker } from './lib/stockfish.mjs';
import { searchLines } from './lib/lineSearch.mjs';

const FILES = 'abcdefgh';

function buildFen({ pawnFile, pawnRank, wrSq, wkSq, dkSq, defStyle, drSq }) {
  const pawnSq = FILES[pawnFile] + pawnRank;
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

const ORIENTATIONS = ['file', 'rank'];
const PAWN_FILES = [3, 4, 2, 5];
const PAWN_RANKS = [2, 3, 4];
const GAPS = [2, 3, 4];
const DEF_STYLES = ['bare-king', 'rook'];

// Interleaved across orientation × pawn file so the candidate budget
// can't be exhausted on 'file'-orientation candidates before 'rank'
// ever gets tried (or on one pawn file before the others).
function* candidates() {
  const groups = [];
  for (const orientation of ORIENTATIONS) {
    for (const pawnFile of PAWN_FILES) {
      groups.push([...genForGroup(orientation, pawnFile)]);
    }
  }
  const maxLen = Math.max(...groups.map((g) => g.length));
  for (let i = 0; i < maxLen; i++) {
    for (const g of groups) {
      if (g[i]) yield g[i];
    }
  }
}

function* genForGroup(orientation, pawnFile) {
  {
    {
      for (const pawnRank of PAWN_RANKS) {
        for (const gap of GAPS) {
          for (const defStyle of DEF_STYLES) {
            const wkFile = pawnFile;
            const wkRank = Math.max(1, pawnRank - 1);
            const wkSq = FILES[wkFile] + wkRank;

            if (orientation === 'file') {
              // Rook holds the pawn's file at a fixed low rank; the enemy
              // king is `gap` files away, unable to cross.
              const wrSq = FILES[pawnFile] + Math.max(1, pawnRank - 2);
              for (const dir of [1, -1]) {
                const dkFile = pawnFile + dir * gap;
                if (dkFile < 0 || dkFile > 7) continue;
                for (const dkRank of [4, 5]) {
                  const dkSq = FILES[dkFile] + dkRank;
                  const drSq = defStyle === 'rook' ? FILES[dkFile] + 8 : null;
                  const fen = buildFen({ pawnFile, pawnRank, wrSq, wkSq, dkSq, defStyle, drSq });
                  if (fen) yield { fen, meta: { orientation, pawnFile, pawnRank, gap, dir, defStyle } };
                }
              }
            } else {
              // Rook holds a rank between the enemy king and the pawn.
              const cutRank = pawnRank + gap;
              if (cutRank < 1 || cutRank > 7) continue;
              const wrFile = pawnFile < 4 ? 1 : 6;
              const wrSq = FILES[wrFile] + cutRank;
              for (const dkFile of [pawnFile - 1, pawnFile + 1].filter((f) => f >= 0 && f <= 7)) {
                const dkRank = Math.min(8, cutRank + 2);
                const dkSq = FILES[dkFile] + dkRank;
                const drSq = defStyle === 'rook' ? FILES[dkFile] + Math.max(1, dkRank - 1) : null;
                const fen = buildFen({ pawnFile, pawnRank, wrSq, wkSq, dkSq, defStyle, drSq });
                if (fen) yield { fen, meta: { orientation, pawnFile, pawnRank, gap, defStyle } };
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
  const defDesc = meta.defStyle === 'rook' ? 'against a defending rook' : 'against a bare king';
  return `${meta.orientation}-cutoff, ${fileLetter}-file pawn on rank ${meta.pawnRank}, gap ${meta.gap} — ${defDesc}`;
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
    // Same as Rook Behind the Passed Pawn — dtz=1 is common and not a
    // sign of triviality for pawn-push-driven endings like this.
    minDtzForWin: 1,
    describeCandidate,
    courseTitle: 'Cutting Off the King',
    reportSlug: 'cutting-off-the-king',
  });

  ranker.quit();
  process.stderr.write(`\nAccepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
