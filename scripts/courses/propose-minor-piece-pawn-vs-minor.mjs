#!/usr/bin/env node
/**
 * scripts/courses/propose-minor-piece-pawn-vs-minor.mjs
 *
 * Line-planning search for Minor Piece and Pawn vs Minor Piece: same
 * piece type on both sides (K+N+P vs K+N, and K+B+P vs K+B with
 * matching bishop colours) — when the extra pawn is enough to win vs
 * when the weaker side's blockade/fortress holds the draw.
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

function buildFen({ pawnFile, pawnRank, wPieceSq, bPieceSq, wkSq, bkSq, pieceType }) {
  const pawnSq = FILES[pawnFile] + pawnRank;
  const squares = new Set([pawnSq, wPieceSq, bPieceSq, wkSq, bkSq]);
  if (squares.size !== 5) return null;
  const grid = {
    [pawnSq]: 'P',
    [wPieceSq]: pieceType,
    [bPieceSq]: pieceType.toLowerCase(),
    [wkSq]: 'K',
    [bkSq]: 'k',
  };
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

const PAWN_FILES = [1, 3, 4, 6];
const PAWN_RANKS = [4, 5, 6];
const WPIECE_OFFSETS = [[0, -2], [0, -1], [-1, -1], [1, -1], [-2, 0], [2, 0]];
const BPIECE_OFFSETS = [[0, 2], [0, 3], [-1, 2], [1, 2], [0, 4]];
const WK_OFFSETS = [[-2, -1], [2, -1], [0, -2]];
const BK_OFFSETS = [[0, 3], [-1, 3], [1, 3], [0, 4]];

function* candidates(pieceType) {
  for (const pawnFile of PAWN_FILES) {
    for (const pawnRank of PAWN_RANKS) {
      for (const [wdf, wdr] of WPIECE_OFFSETS) {
        const wPieceSq = sqAt(pawnFile + wdf, pawnRank + wdr);
        if (!wPieceSq) continue;
        for (const [bdf, bdr] of BPIECE_OFFSETS) {
          const bPieceSq = sqAt(pawnFile + bdf, pawnRank + bdr);
          if (!bPieceSq) continue;
          for (const [wkdf, wkdr] of WK_OFFSETS) {
            const wkSq = sqAt(pawnFile + wkdf, pawnRank + wkdr);
            if (!wkSq) continue;
            for (const [bkdf, bkdr] of BK_OFFSETS) {
              const bkSq = sqAt(pawnFile + bkdf, pawnRank + bkdr);
              if (!bkSq) continue;
              const fen = buildFen({ pawnFile, pawnRank, wPieceSq, bPieceSq, wkSq, bkSq, pieceType });
              if (fen) yield { fen, meta: { pawnFile, pawnRank, wPieceSq, bPieceSq, wkSq, bkSq, pieceType } };
            }
          }
        }
      }
    }
  }
}

function describeCandidate(meta, tb) {
  const fileLetter = FILES[meta.pawnFile];
  const pieceName = meta.pieceType === 'N' ? 'knight' : 'bishop';
  return `${fileLetter}${meta.pawnRank} pawn, ${pieceName}s on ${meta.wPieceSq}/${meta.bPieceSq} (${tb.category})`;
}

async function run(pieceType, expectedResult, reportSlug, maxAccepted) {
  const ranker = makeRanker('/opt/homebrew/bin/stockfish', { multiPv: 6, depth: 12 });
  await ranker.ready;
  const { accepted, rejected, tried } = await searchLines({
    candidates: candidates(pieceType),
    expectedResult,
    ranker,
    probePlies: 12,
    maxAccepted,
    maxCandidatesTried: 3000,
    minDtzForWin: 1,
    describeCandidate,
    courseTitle: `Minor Piece and Pawn vs Minor Piece (${pieceType}, ${expectedResult})`,
    reportSlug,
  });
  ranker.quit();
  process.stderr.write(`${reportSlug}: accepted ${accepted.length} / tried ${tried} / rejected ${rejected.length}\n`);
}

async function main() {
  await run('N', 'win', 'minor-pawn-vs-minor-knight-win', 8);
  await run('N', 'draw', 'minor-pawn-vs-minor-knight-draw', 8);
  await run('B', 'win', 'minor-pawn-vs-minor-bishop-win', 8);
  await run('B', 'draw', 'minor-pawn-vs-minor-bishop-draw', 8);
  quitTablebase();
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
