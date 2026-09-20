#!/usr/bin/env node
/**
 * scripts/courses/propose-short-side-defense.mjs
 *
 * Line-planning search for the Short-Side Defense course (White defends,
 * draw). Only meaningfully distinct from Philidor/Vancura for central
 * pawns (c/d/e/f) — the long-side/short-side split needs room on both
 * sides of the pawn's file, which b/g and a/h pawns don't leave.
 * Parameterizes: pawn file, which side is "short" (kingside vs
 * queenside — the defending king's corner), how many files the attacking
 * rook is cut off along the long side, and the defending rook's file/rank
 * on the short side.
 */

import { makeRanker } from './lib/stockfish.mjs';
import { searchLines } from './lib/lineSearch.mjs';

const FILES = 'abcdefgh';

function buildFen({ pawnFile, akFile, akRank, arFile, arRank, dkSq, drSq }) {
  const pawnSq = FILES[pawnFile] + '5';
  const akSq = FILES[akFile] + akRank;
  const arSq = FILES[arFile] + arRank;
  const squares = new Set([pawnSq, akSq, arSq, dkSq, drSq]);
  if (squares.size !== 5) return null;

  const grid = Object.create(null);
  grid[pawnSq] = 'p';
  grid[akSq] = 'k';
  grid[arSq] = 'r';
  grid[dkSq] = 'K';
  grid[drSq] = 'R';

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

const PAWN_FILES = [4, 3, 2, 5]; // e, d, c, f — central only
const SHORT_SIDES = ['kingside', 'queenside'];
const LONG_RANKS = [1, 2, 3];
const SHORT_DK = ['corner']; // g8/h8-style — 'edge' dropped, it was mostly redundant with 'corner' and ate budget

// Interleaved so every pawn file gets a fair share of the candidate
// budget instead of exhausting it entirely on the first file in the
// list before ever trying the others (what happened before this fix).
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
  for (const shortSide of SHORT_SIDES) {
    const akFile = pawnFile; // attacking king in front of the pawn
    const akRank = 6;
    const longFileIdx = shortSide === 'kingside' ? 0 : 7; // a-file if short side is kingside, h-file if short side is queenside
    const longFileLetter = FILES[longFileIdx];
    for (const arRank of LONG_RANKS) {
      const shortFiles = shortSide === 'kingside' ? [6, 7] : [0, 1]; // g/h or a/b
      for (const dkFileIdx of shortFiles) {
        for (const dkStyle of SHORT_DK) {
          const dkRank = dkStyle === 'corner' ? 8 : 7;
          for (const drFileIdx of shortFiles) {
            for (const drRank of [1, 2, 3]) {
              const dkSq = FILES[dkFileIdx] + dkRank;
              const drSq = FILES[drFileIdx] + drRank;
              const arSq = longFileLetter + arRank;
              const fen = buildFen({ pawnFile, akFile, akRank, arFile: longFileIdx, arRank, dkSq, drSq });
              if (fen) yield { fen, meta: { pawnFile, shortSide, arRank, dkSq, drSq, arSq } };
            }
          }
        }
      }
    }
  }
}

function describeCandidate(meta) {
  const fileLetter = FILES[meta.pawnFile];
  return `${fileLetter}-file — defending king/rook confined to the ${meta.shortSide} (short side), attacking rook cutting off on the long side at rank ${meta.arRank}, defending rook on ${meta.drSq}`;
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
    maxCandidatesTried: 400,
    describeCandidate,
    courseTitle: 'Short-Side Defense',
    reportSlug: 'short-side-defense',
  });

  ranker.quit();
  process.stderr.write(`\nAccepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
