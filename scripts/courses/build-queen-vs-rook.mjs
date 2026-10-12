#!/usr/bin/env node
/**
 * scripts/courses/build-queen-vs-rook.mjs
 *
 * Queen vs Rook: K+Q vs K+R, White to attack. Notoriously long — well
 *-known sources put the theoretical worst case near 30-35 moves — so
 * this reuses Bishop and Knight Mate's bespoke single-search-per-ply
 * mate finder (lib/mateLine.mjs's buildForcedWinLine) rather than
 * buildGenericLine's dtz-tiering (no dtz locally anyway). Completion is
 * "the rook is won" (material transitions to a trivial K+Q vs K) OR
 * checkmate — whichever comes first; the classic technique is to win
 * the rook, not necessarily play all the way to mate.
 *
 * Same real 50-move-rule safety net as Bishop and Knight Mate:
 * chess.js's own isDraw() must never fire before completion —
 * independent of the tablebase, whose local WDL tables don't encode
 * the halfmove counter at all.
 */

import { setTablebaseBackend, tablebase, quitTablebase } from './lib/tablebase.mjs';
import { makeMateRanker, buildForcedWinLine } from './lib/mateLine.mjs';
import { buildFacts } from './facts.mjs';
import { buildLineJson, buildCourseJson, writeCourseJson, writeCourseReviewReport } from './output.mjs';
import { Chess } from 'chess.js';
import { applyQueenRookPedagogy } from './lib/queenRookPedagogy.mjs';

setTablebaseBackend('local');

const SF_PATH = '/opt/homebrew/bin/stockfish';

// Defending king+rook configurations: rook defended by its own king
// (the hardest, most natural defensive setup) at a range of distances
// and board regions from the attacking king+queen.
const SETUPS = [
  { label: 'Rook Defended by King, Centre Board', wkSq: 'c2', qSq: 'g1', bkSq: 'd5', brSq: 'd4' },
  { label: 'Rook Defended by King, Near an Edge', wkSq: 'c3', qSq: 'g2', bkSq: 'e7', brSq: 'e6' },
  { label: 'Rook Cut Off From Its King', wkSq: 'd5', qSq: 'h8', bkSq: 'g6', brSq: 'a4' },
  { label: 'Rook Defended by King, Corner Defence', wkSq: 'e2', qSq: 'h6', bkSq: 'b7', brSq: 'b6' },
  { label: 'Rook Shielding on a Central File', wkSq: 'c3', qSq: 'h1', bkSq: 'e6', brSq: 'e5' },
  { label: 'Rook Far From Both Kings', wkSq: 'f2', qSq: 'a1', bkSq: 'g5', brSq: 'b5' },
];

function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function isComplete(fen, chess) {
  if (chess.isCheckmate()) return true;
  return !fen.split(' ')[0].includes('r'); // Black's rook is gone
}

async function main() {
  const mateRanker = makeMateRanker(SF_PATH, { depth: 22 });
  await mateRanker.ready;
  process.stderr.write('Mate ranker ready.\n');

  const lineReports = [];

  for (const setup of SETUPS) {
    const grid = { [setup.wkSq]: 'K', [setup.qSq]: 'Q', [setup.bkSq]: 'k', [setup.brSq]: 'r' };
    const squares = new Set(Object.keys(grid));
    const id = slugify(setup.label);
    if (squares.size !== 4) { lineReports.push({ id, name: setup.label, droppedReason: 'square collision' }); continue; }

    const FILES = 'abcdefgh';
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
    const realFen = `${rows.join('/')} w - - 0 1`;

    let chess;
    try { chess = new Chess(realFen); } catch { lineReports.push({ id, name: setup.label, droppedReason: 'illegal FEN' }); continue; }
    if (chess.isCheckmate() || chess.isStalemate() || chess.inCheck()) { lineReports.push({ id, name: setup.label, droppedReason: 'terminal/check at start' }); continue; }

    const tb = await tablebase(realFen);
    if (!tb || tb.category !== 'win') {
      lineReports.push({ id, name: setup.label, droppedReason: `not a win (category=${tb?.category})` });
      continue;
    }

    process.stderr.write(`\n--- line: ${setup.label} ---\n`);
    let result;
    try {
      result = await buildForcedWinLine(realFen, mateRanker, (s) => process.stderr.write(s + '\n'), 90, isComplete);
    } catch (e) {
      lineReports.push({ id, name: setup.label, droppedReason: `line build failed: ${e.message}` });
      continue;
    }

    const facts = buildFacts(result.steps, 'win');
    const moves = Math.ceil(result.plies / 2);
    lineReports.push({
      id, name: setup.label,
      techniqueSummary: "Drive the king and rook into a fork with forcing checks, then win the exposed rook.",
      distinctnessNote: `${setup.label} — the rook is won in ${moves} moves (${result.plies} plies), verified safely under the 50-move rule.`,
      startFen: realFen,
      expectedResult: 'win',
      tb: { category: tb.category, dtz: null },
      checkpointAchievedAtPly: {},
      facts,
      coachTextByPly: new Map(),
      verifyResults: new Map(),
      variants: [],
      useCheckpoints: false,
    });
    process.stderr.write(`  SHIPPED — won in ${moves} moves\n`);
  }

  mateRanker.quit();
  quitTablebase();

  const shipped = lineReports.filter((r) => !r.droppedReason);
  const dropped = lineReports.filter((r) => r.droppedReason);

  const courseJson = applyQueenRookPedagogy(buildCourseJson({
    id: 'queen-vs-rook',
    trackId: 'queen-and-fortress-endgames',
    title: 'Queen vs Rook',
    description: 'Winning the rook against a lone king and rook — one of the longest basic techniques in chess.',
    lines: shipped.map((r) => buildLineJson(r)),
  }));
  writeCourseJson('content/courses/queen-vs-rook.json', courseJson);
  writeCourseReviewReport('scripts/courses/reports/queen-vs-rook-review.md', { title: 'Queen vs Rook', lineReports });

  process.stderr.write(`\n=== Queen vs Rook: ${shipped.length} shipped, ${dropped.length} dropped ===\n`);
  for (const d of dropped) process.stderr.write(`  DROPPED: ${d.name} — ${d.droppedReason}\n`);
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
