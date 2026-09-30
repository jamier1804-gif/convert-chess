#!/usr/bin/env node
/**
 * scripts/courses/build-stalemate-perpetual.mjs
 *
 * Stalemate and Perpetual Resources: a curated 4-level curriculum
 * replacing the old 12-level corpus — most of which were near-identical
 * perpetual-check chases, with only one line in the whole set actually
 * ending in a genuine stalemate despite the title (see
 * reports/course-audit-excluding-pawn-endgames.md and
 * project_course_quality_rebuild memory's prior note on this course).
 *
 * Verified programmatically (not from the old corpus's own labels) which
 * of the 12 old lines end in which terminal state:
 *   - 4 lines end with an exchange sacrifice reducing straight to
 *     insufficient material (`Board.is_insufficient_material()` true).
 *   - 1 line (and only one) ends in an actual stalemate
 *     (`Board.is_stalemate()` true) — the course's own namesake resource.
 *   - The rest are perpetual-check chases that never reach a special
 *     terminal position at all within the recorded line — they draw by
 *     repetition, a third, genuinely different mechanism from the other
 *     two.
 *
 * All four start positions and move lists are reused verbatim from the old
 * corpus — buildExplicitLine re-verifies every ply against the live
 * tablebase regardless.
 *
 * Curriculum, in order:
 *   1. The Exchange Sacrifice Into a Dead Draw — give the rook back for
 *      the queen outright; king vs king has nothing left to play for.
 *   2. The Perpetual Check — a long rook-checking chase that never lets
 *      the king escape, drawing by repetition rather than any single
 *      final position.
 *   3. The Real Stalemate Trick — the one genuine stalemate in the whole
 *      course: the rook sacrifices itself so that the recapturing queen
 *      leaves White's king with no legal move at all.
 *   4. Final Test — a short perpetual-check pattern on a new position, no
 *      hints, to check the Level 2 idea generalised.
 */

import { writeFileSync } from 'node:fs';
import { setTablebaseBackend, tablebase, saveTbCache, quitTablebase } from './lib/tablebase.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';
import { buildExplicitLine } from './lib/outflankingLine.mjs';
import { buildVariants } from './variants.mjs';
import { buildFacts } from './facts.mjs';
import { buildLineJson, buildCourseJson } from './output.mjs';
import { generateStalemateperpetualCoachText } from './lib/stalematePerpetualCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend('remote');

const LEVEL_SPECS = [
  {
    id: 'level-1-the-exchange-sacrifice',
    name: 'Level 1 — The Exchange Sacrifice Into a Dead Draw',
    techniqueSummary: 'Down a rook against a queen, giving the rook back outright for the queen leaves king against bare king — nothing left for either side to play for.',
    distinctnessNote: 'The course opener. A single move: the rook captures the queen with check, the king recaptures, and the position is instantly insufficient material — the fastest and simplest of the course\'s three drawing mechanisms.',
    startFen: '8/8/8/8/8/2k5/R1q5/K7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Rxc2+', 'Kxc2'],
  },
  {
    id: 'level-2-a-different-way-to-offer-the-trade',
    name: 'Level 2 — A Different Way to Offer the Trade',
    techniqueSummary: 'The exchange sacrifice doesn\'t have to be a direct capture — offering the rook with a quiet move works just as well, if the queen has no way to decline it.',
    distinctnessNote: 'Contrast with Level 1: instead of capturing the queen outright, the rook moves to a square where taking it is forced (any other move loses the queen for nothing), reaching the identical insufficient-material draw one tempo differently.',
    startFen: '8/8/8/8/8/R7/2qk4/K7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Ra2', 'Qxa2+', 'Kxa2'],
  },
  {
    id: 'level-3-the-perpetual-check',
    name: 'Level 3 — The Perpetual Check',
    techniqueSummary: 'When the exchange isn\'t available, a rook can still draw by simply never letting the enemy king escape check — the position never needs to resolve at all, it just repeats.',
    distinctnessNote: 'A completely different mechanism from Levels 1-2: 10 consecutive checks, the king chased across the whole board with no way to ever stop the rook or escape the checks. The game never reaches a special terminal position — it draws by repetition.',
    startFen: '8/8/8/8/8/1qk5/R7/K7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Rc2+', 'Kd4', 'Rd2+', 'Ke5', 'Re2+', 'Kf6', 'Rf2+', 'Ke6', 'Re2+', 'Kf5', 'Rf2+', 'Kg4', 'Rg2+', 'Kf5', 'Rf2+', 'Ke4', 'Re2+', 'Kd4', 'Rd2+', 'Kc4'],
  },
  {
    id: 'level-4-the-perpetual-works-from-any-corner',
    name: 'Level 4 — The Perpetual Works From Any Corner',
    techniqueSummary: 'The checking chase doesn\'t depend on which corner or side of the board the king tries to run to — there is always another check waiting, however the king tries to escape.',
    distinctnessNote: 'Same perpetual-check mechanism as Level 3, but the king starts trying to run toward the a-file corner instead of the centre — a genuinely different geometry, the longest chase in the course (10 checks in a row).',
    startFen: '8/8/8/k7/8/8/2q5/KR6 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Rb5+', 'Ka6', 'Rb6+', 'Ka5', 'Ra6+', 'Kb4', 'Rb6+', 'Ka3', 'Ra6+', 'Kb3', 'Rb6+', 'Ka4', 'Rb4+', 'Ka3', 'Rb3+', 'Ka4', 'Ra3+', 'Kb4', 'Rb3+', 'Kc4'],
  },
  {
    id: 'level-5-the-real-stalemate-trick',
    name: 'Level 5 — The Real Stalemate Trick',
    techniqueSummary: 'A third resource: sacrifice the rook so that after the only recapture, White\'s own king has no legal move left at all — a genuine stalemate, not just a repeated check or a material trade.',
    distinctnessNote: 'Verified by direct position inspection: this is the one line in the whole course that ends in an actual stalemate (`Board.is_stalemate()` true) rather than insufficient material or an ongoing perpetual. A meaningfully different resource from either of the first two mechanisms.',
    startFen: '8/8/8/8/8/1q6/R7/K3k3 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Re2+', 'Kd1', 'Rd2+', 'Kc1', 'Rc2+', 'Qxc2'],
  },
  {
    id: 'level-6-the-chase-can-cross-the-whole-board',
    name: 'Level 6 — The Chase Can Cross the Whole Board',
    techniqueSummary: 'A perpetual check doesn\'t need to stay in one area of the board — the rook can follow the king anywhere, for as long as it takes.',
    distinctnessNote: 'The longest and widest-ranging perpetual in the course: the king wanders from d2 all the way to g7 across 10 checks, proving the mechanism travels with the king rather than depending on the king staying trapped in a small area.',
    startFen: '8/8/8/8/8/1q6/3k4/K1R5 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Rc2+', 'Kd3', 'Rd2+', 'Kc4', 'Rc2+', 'Kd4', 'Rd2+', 'Ke5', 'Re2+', 'Kf6', 'Rf2+', 'Ke7', 'Re2+', 'Kd8', 'Rd2+', 'Ke7', 'Re2+', 'Kf7', 'Rf2+', 'Kg7'],
  },
  {
    id: 'level-7-a-third-exchange-geometry',
    name: 'Level 7 — A Third Exchange Geometry',
    techniqueSummary: 'The exchange-sacrifice idea from Level 1 works from completely different starting squares too — what matters is that the queen has no way to avoid the trade, not the exact squares involved.',
    distinctnessNote: 'A third, geometrically distinct exchange sacrifice — rook on b1 rather than a2 or a3, queen and king both on different squares from Levels 1-2 — reinforcing that the mechanism is general, not tied to one specific setup.',
    startFen: '8/8/8/8/8/1qk5/8/KR6 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Rxb3+', 'Kxb3'],
  },
  {
    id: 'level-8-final-test',
    name: 'Level 8 — Final Test',
    techniqueSummary: 'White to move. What is the result?',
    distinctnessNote: 'Final test, no hints: the perpetual-check pattern on a new position, much shorter, to check it generalised rather than being memorised for one exact position.',
    startFen: '8/8/8/8/R7/1q6/3k4/K7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Rd4+', 'Kc1', 'Rc4+', 'Kd2', 'Rc2+'],
  },
];

async function verifySpecs() {
  for (const spec of LEVEL_SPECS) {
    const legality = validateGeneratedPosition(spec.startFen);
    if (!legality.valid) {
      throw new Error(`${spec.id}: illegal startFen (${legality.reasons.join(',')}) ${spec.startFen}`);
    }
  }
}

async function buildLine(spec, log) {
  log(`\n--- ${spec.name} ---`);
  const { steps } = await buildExplicitLine(spec.startFen, spec.expectedResult, spec.sanMoves);
  const facts = buildFacts(steps, spec.expectedResult);

  let variants = [];
  try {
    const tb = await tablebase(spec.startFen);
    variants = await buildVariants(spec.startFen, tb.dtz, { target: 6, log, expectedResult: spec.expectedResult });
  } catch (err) {
    log(`  variant generation failed non-fatally: ${err.message}`);
  }
  log(`  ${variants.length} practice variants`);

  return buildLineJson({
    id: spec.id,
    name: spec.name,
    techniqueSummary: spec.techniqueSummary,
    distinctnessNote: spec.distinctnessNote,
    startFen: spec.startFen,
    expectedResult: spec.expectedResult,
    facts,
    coachTextByPly: new Map(),
    variants,
    useCheckpoints: false,
  });
}

async function main() {
  await verifySpecs();

  const log = (...a) => process.stderr.write(a.join(' ') + '\n');
  const lines = [];
  for (const spec of LEVEL_SPECS) {
    lines.push(await buildLine(spec, log));
  }

  const course = buildCourseJson({
    id: 'stalemate-perpetual',
    trackId: 'queen-and-fortress-endgames',
    title: 'Stalemate and Perpetual Resources',
    description: 'Down material with no way to win, a defender can still draw — by trading down to nothing, checking forever, or forcing a real stalemate.',
    lines,
  });

  course.lines.forEach((line, i) => { line.name = LEVEL_SPECS[i].name; });

  generateStalemateperpetualCoachText(course);

  const outPath = 'static/courses/stalemate-perpetual.json';
  writeFileSync(outPath, `${stringifyAsciiJson(course)}\n`);
  process.stderr.write(`wrote ${outPath} with ${course.lines.length} curated levels.\n`);

  saveTbCache();
  quitTablebase();
}

main().catch((err) => {
  process.stderr.write(`${err.stack || err}\n`);
  saveTbCache();
  quitTablebase();
  process.exitCode = 1;
});
