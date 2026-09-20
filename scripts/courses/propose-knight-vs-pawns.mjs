#!/usr/bin/env node
/**
 * scripts/courses/propose-knight-vs-pawns.mjs
 *
 * Line-planning search for Knight vs Pawns: K+N vs K+P (White has the
 * knight, Black has a lone passed pawn) — whether the knight can catch
 * or blockade it. "Knight vs Pawns" (plural) would need 2+ pawns, but
 * K+N vs K+PP is 5 men and still fits — included alongside the
 * single-pawn case. Ships both outcomes (knight holds = draw/win for
 * White depending on framing; knight can't cope = loss, i.e. this
 * course's expectedResult is White's result with White defending via
 * the knight).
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

function buildFen1P({ pawnFile, pawnRank, nSq, wkSq, bkSq }) {
  const pawnSq = FILES[pawnFile] + pawnRank;
  const squares = new Set([pawnSq, nSq, wkSq, bkSq]);
  if (squares.size !== 4) return null;
  const grid = { [pawnSq]: 'p', [nSq]: 'N', [wkSq]: 'K', [bkSq]: 'k' };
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

const PAWN_FILES = [0, 2, 4, 7]; // a, c, e, h — include both rook pawns (the hardest case for a knight)
const PAWN_RANKS = [2, 3, 4, 5];
const N_OFFSETS = [];
for (let df = -3; df <= 3; df++) for (let dr = -2; dr <= 4; dr++) if (!(df === 0 && dr === 0)) N_OFFSETS.push([df, dr]);
const WK_OFFSETS = [[0, -1], [1, -1], [-1, -1], [2, 0], [-2, 0]];
const BK_OFFSETS = [[0, -1], [-1, -1], [1, -1], [0, 1]];

function* candidates() {
  for (const pawnFile of PAWN_FILES) {
    for (const pawnRank of PAWN_RANKS) {
      for (const [ndf, ndr] of N_OFFSETS) {
        const nSq = sqAt(pawnFile + ndf, pawnRank + ndr);
        if (!nSq) continue;
        for (const [wkdf, wkdr] of WK_OFFSETS) {
          const wkSq = sqAt(pawnFile + wkdf, pawnRank + wkdr);
          if (!wkSq) continue;
          for (const [bkdf, bkdr] of BK_OFFSETS) {
            const bkSq = sqAt(pawnFile + bkdf, pawnRank + bkdr);
            if (!bkSq) continue;
            const fen = buildFen1P({ pawnFile, pawnRank, nSq, wkSq, bkSq });
            if (fen) yield { fen, meta: { pawnFile, pawnRank, nSq, wkSq, bkSq } };
          }
        }
      }
    }
  }
}

function describeCandidate(meta, tb) {
  const fileLetter = FILES[meta.pawnFile];
  return `Black ${fileLetter}${meta.pawnRank} pawn, White knight on ${meta.nSq} (${tb.category} for White)`;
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
    courseTitle: `Knight vs Pawns (${expectedResult} lines)`,
    reportSlug,
  });
  ranker.quit();
  process.stderr.write(`${expectedResult.toUpperCase()}: accepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);
}

// Third variant: flip roles so "the knight can't stop it" becomes a
// clean White-wins search instead of needing a 'loss' probe (lineSearch's
// probe step only knows how to verify 'win'/'draw' outcomes) — White has
// the pawn here, Black has the defending knight, and a White win means
// the pawn queens despite the knight's best efforts.
function buildFenFlipped({ pawnFile, pawnRank, nSq, wkSq, bkSq }) {
  const pawnSq = FILES[pawnFile] + pawnRank;
  const squares = new Set([pawnSq, nSq, wkSq, bkSq]);
  if (squares.size !== 4) return null;
  const grid = { [pawnSq]: 'P', [nSq]: 'n', [wkSq]: 'K', [bkSq]: 'k' };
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

function* candidatesFlipped() {
  for (const pawnFile of PAWN_FILES) {
    for (const pawnRank of PAWN_RANKS) {
      for (const [ndf, ndr] of N_OFFSETS) {
        const nSq = sqAt(pawnFile + ndf, pawnRank + ndr);
        if (!nSq) continue;
        for (const [wkdf, wkdr] of WK_OFFSETS) {
          const wkSq = sqAt(pawnFile + wkdf, pawnRank + wkdr);
          if (!wkSq) continue;
          for (const [bkdf, bkdr] of BK_OFFSETS) {
            const bkSq = sqAt(pawnFile + bkdf, pawnRank + bkdr);
            if (!bkSq) continue;
            const fen = buildFenFlipped({ pawnFile, pawnRank, nSq, wkSq, bkSq });
            if (fen) yield { fen, meta: { pawnFile, pawnRank, nSq, wkSq, bkSq } };
          }
        }
      }
    }
  }
}

async function runFlipped(reportSlug, maxAccepted) {
  const ranker = makeRanker('/opt/homebrew/bin/stockfish', { multiPv: 6, depth: 12 });
  await ranker.ready;
  const { accepted, rejected, tried } = await searchLines({
    candidates: candidatesFlipped(),
    expectedResult: 'win',
    ranker,
    probePlies: 12,
    maxAccepted,
    maxCandidatesTried: 4000,
    minDtzForWin: 1,
    describeCandidate: (meta, tb) => `White ${FILES[meta.pawnFile]}${meta.pawnRank} pawn queens despite the defending knight on ${meta.nSq} (${tb.category} for White)`,
    courseTitle: 'Knight vs Pawns (the knight fails)',
    reportSlug,
  });
  ranker.quit();
  process.stderr.write(`KNIGHT-FAILS: accepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);
}

async function main() {
  await run('draw', 'knight-vs-pawns-draw', 12); // knight holds
  await run('win', 'knight-vs-pawns-win', 12); // knight wins the pawn outright
  await runFlipped('knight-vs-pawns-fails', 10); // knight can't stop the pawn
  quitTablebase();
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
