#!/usr/bin/env node
/**
 * scripts/courses/build-bishop-knight-mate.mjs
 *
 * Bishop and Knight Mate. Doesn't go through generate-course.mjs's
 * normal per-line pipeline — that assumes buildGenericLine (dtz-tiered,
 * promotion-or-checkpoint-terminated), neither of which fits this
 * course: there's no dtz locally and no pawn to promote, so the only
 * valid completion is checkmate itself, reached via
 * lib/mateLine.mjs's bespoke mate-search + 50-move-rule safety net
 * (already run once, in propose-bishop-knight-mate.mjs, which is where
 * the actual line generation and verification happened).
 *
 * Also doesn't run variants.mjs: that module is pawn-anchored (every
 * transform shifts/mirrors around a pawn+king anchor) and there's no
 * pawn in a bishop-and-knight mate. Ships variants: [] — Practice mode
 * already falls back cleanly to the start position alone when a line
 * has none (already shipping that way for one Rook-Behind-the-Passed-
 * Pawn line).
 */

import { setTablebaseBackend, tablebase, quitTablebase } from './lib/tablebase.mjs';
import { makeMateRanker, buildMateLine } from './lib/mateLine.mjs';
import { buildFacts } from './facts.mjs';
import { buildLineJson, buildCourseJson, writeCourseJson, writeCourseReviewReport } from './output.mjs';
import { applyBishopKnightPedagogy } from './lib/bishopKnightPedagogy.mjs';

setTablebaseBackend('local');

const SF_PATH = '/opt/homebrew/bin/stockfish';

const SETUPS = [
  {
    label: 'light-squared bishop',
    wkSq: 'e6', wbSq: 'c4', wnSq: 'd4',
    bkSquares: ['e4', 'f4', 'g3', 'h2', 'h1', 'g1'],
  },
  {
    label: 'dark-squared bishop',
    wkSq: 'e6', wbSq: 'd4', wnSq: 'c4',
    bkSquares: ['e4', 'f4', 'f3', 'g2', 'h1', 'g8'],
  },
];

function buildFen({ wkSq, wbSq, wnSq, bkSq }) {
  const squares = new Set([wkSq, wbSq, wnSq, bkSq]);
  if (squares.size !== 4) return null;
  const grid = { [wkSq]: 'K', [wbSq]: 'B', [wnSq]: 'N', [bkSq]: 'k' };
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
  return `${rows.join('/')} w - - 0 1`;
}

function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

async function main() {
  const mateRanker = makeMateRanker(SF_PATH, { depth: 20 });
  await mateRanker.ready;
  process.stderr.write('Mate ranker ready.\n');

  const lineReports = [];

  for (const setup of SETUPS) {
    for (const bkSq of setup.bkSquares) {
      const fen = buildFen({ wkSq: setup.wkSq, wbSq: setup.wbSq, wnSq: setup.wnSq, bkSq });
      const name = `${setup.label === 'light-squared bishop' ? 'Light' : 'Dark'}-Squared Bishop, King on ${bkSq}`;
      const id = `${slugify(setup.label)}-king-${bkSq}`;
      if (!fen) { lineReports.push({ id, name, droppedReason: 'square collision' }); continue; }

      const tb = await tablebase(fen);
      if (!tb || tb.category !== 'win') {
        lineReports.push({ id, name, droppedReason: `not a win (category=${tb?.category})` });
        continue;
      }

      process.stderr.write(`\n--- line: ${name} ---\n`);
      let result;
      try {
        result = await buildMateLine(fen, mateRanker, (s) => process.stderr.write(s + '\n'), 80);
      } catch (e) {
        lineReports.push({ id, name, droppedReason: `mate line build failed: ${e.message}` });
        continue;
      }

      const facts = buildFacts(result.steps, 'win');
      const moves = Math.ceil(result.mateInPlies / 2);
      lineReports.push({
        id, name,
        techniqueSummary: "Drive the lone king toward the corner your bishop controls, then coordinate all three pieces to deliver mate.",
        distinctnessNote: `${setup.label}, defending king starting on ${bkSq} — checkmate in ${moves} moves (${result.mateInPlies} plies), verified safely under the 50-move rule.`,
        startFen: fen,
        expectedResult: 'win',
        tb: { category: tb.category, dtz: null },
        checkpointAchievedAtPly: {},
        facts,
        coachTextByPly: new Map(),
        verifyResults: new Map(),
        variants: [],
        useCheckpoints: false,
      });
      process.stderr.write(`  SHIPPED — mate in ${moves} moves\n`);
    }
  }

  mateRanker.quit();
  quitTablebase();

  const shipped = lineReports.filter((r) => !r.droppedReason);
  const dropped = lineReports.filter((r) => r.droppedReason);

  const courseJson = applyBishopKnightPedagogy(buildCourseJson({
    id: 'bishop-knight-mate',
    trackId: 'minor-piece-endgames',
    title: 'Bishop and Knight Mate',
    description: 'The classic hardest-to-learn basic checkmate — driving the lone king to the corner the bishop controls.',
    lines: shipped.map((r) => buildLineJson(r)),
  }));
  writeCourseJson('content/courses/bishop-knight-mate.json', courseJson);
  writeCourseReviewReport('scripts/courses/reports/bishop-knight-mate-review.md', { title: 'Bishop and Knight Mate', lineReports });

  process.stderr.write(`\n=== Bishop and Knight Mate: ${shipped.length} shipped, ${dropped.length} dropped ===\n`);
  for (const d of dropped) process.stderr.write(`  DROPPED: ${d.name} — ${d.droppedReason}\n`);
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
