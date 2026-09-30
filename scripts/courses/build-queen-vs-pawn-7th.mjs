#!/usr/bin/env node
/**
 * scripts/courses/build-queen-vs-pawn-7th.mjs
 *
 * Queen vs Pawn on the 7th: a curated 5-level curriculum replacing the old
 * 20-level corpus — 10 near-identical "queen wins vs a central/knight pawn"
 * levels and 8 near-identical "rook pawn draws" levels, differing mostly by
 * the queen's starting square rather than anything genuinely instructive
 * (see reports/course-audit-excluding-pawn-endgames.md).
 *
 * All five start positions and move lists are reused verbatim from the old
 * corpus — buildExplicitLine re-verifies every ply against the live
 * tablebase regardless.
 *
 * Curriculum, in order:
 *   1. The Queen Wins the Race — against a central pawn, checks drive the
 *      defending king away from its pawn until the queen can finish it or
 *      deliver mate.
 *   2. The Rook-Pawn Draw — the one real exception: a rook pawn defended
 *      by a king already in the corner holds a stalemate-based draw, no
 *      matter how the queen manoeuvres.
 *   3. The Draw Holds However the Attacking King Wanders — the same
 *      rook-pawn fortress, attacking king starting even further away,
 *      proving it's the king-in-the-corner shape that matters, not one
 *      exact square.
 *   4. The Bishop-Pawn Exception — the drawing zone isn't only for rook
 *      pawns: a bishop pawn with the defending king tucked in the right
 *      corner square draws too.
 *   5. Final Test — the same bishop-pawn draw with the attacking king
 *      centralised instead of cornered, no hints, to check it generalised.
 */

import { writeFileSync } from 'node:fs';
import { setTablebaseBackend, tablebase, saveTbCache, quitTablebase } from './lib/tablebase.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';
import { buildExplicitLine } from './lib/outflankingLine.mjs';
import { buildVariants } from './variants.mjs';
import { buildFacts } from './facts.mjs';
import { buildLineJson, buildCourseJson } from './output.mjs';
import { generateQueenVsPawnCoachText } from './lib/queenVsPawnCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend('remote');

const LEVEL_SPECS = [
  {
    id: 'level-1-the-queen-wins-the-race',
    name: 'Level 1 — The Queen Wins the Race',
    techniqueSummary: 'Against a central pawn one step from queening, the queen gives checks that drive the defending king away from its own pawn, until it can safely capture the pawn or deliver mate.',
    distinctnessNote: 'The course opener. Central e-pawn, a completely normal winning shape — checks force the king back and forth until the queen is close enough to finish the job with mate.',
    startFen: '8/4K3/8/8/6Q1/8/4p3/4k3 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Ke6', 'Kd1', 'Kd5', 'Ke1', 'Ke4', 'Kd2', 'Qg2', 'Kd1', 'Qf3', 'Ke1', 'Kd3', 'Kd1', 'Qxe2+', 'Kc1', 'Qc2#'],
  },
  {
    id: 'level-2-the-rook-pawn-draw',
    name: 'Level 2 — The Rook-Pawn Draw',
    techniqueSummary: 'A rook pawn is the one real exception: with the defending king already tucked into the corner, queening the pawn simply hands Black a stalemate — the queen can never make progress here.',
    distinctnessNote: 'Rook pawn (a-file), defending king already on a1 — the classic drawing shape. Only 3 White moves: however the king approaches, it can never actually improve the position, and the pawn eventually queens into a dead draw.',
    startFen: '8/K7/8/8/6Q1/8/p7/k7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Ka6', 'Kb2', 'Kb6', 'Kc2', 'Kc5', 'a1=Q'],
  },
  {
    id: 'level-3-the-draw-holds-however-the-king-wanders',
    name: 'Level 3 — The Draw Holds However the Attacking King Wanders',
    techniqueSummary: 'The same corner fortress holds even with the attacking king and queen starting much further away — it\'s the king-in-the-corner shape itself that draws, not the exact starting squares.',
    distinctnessNote: 'Same rook-pawn drawing shape as Level 2, but the attacking king starts on a8 (even further back) and the queen on h5 — a genuinely different starting configuration reaching the identical fortress.',
    startFen: 'K7/8/8/7Q/8/8/p7/k7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Qd5', 'Kb1', 'Qb5+', 'Ka1', 'Qe2', 'Kb1', 'Qe1+', 'Kb2', 'Kb8', 'a1=Q'],
  },
  {
    id: 'level-4-a-longer-race-the-same-idea',
    name: 'Level 4 — A Longer Race, the Same Idea',
    techniqueSummary: 'Against a central pawn, the same checking technique wins even when it takes longer and the queen has to work harder to close the net — including delivering mate directly this time.',
    distinctnessNote: 'd-file pawn, a genuinely longer and more realistic winning line (11 White moves) than Level 1\'s 8 — includes the defending pawn under-promoting to a knight in a desperate try, which changes nothing, and ends in an actual queen mate rather than just capturing the pawn.',
    startFen: '3K4/8/8/3Q4/8/8/3p4/3k4 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Qc4', 'Ke1', 'Qe6+', 'Kf2', 'Qd5', 'd1=N', 'Qxd1', 'Ke3', 'Qe1+', 'Kf3', 'Kd7', 'Kf4', 'Ke6', 'Kg4', 'Qe3', 'Kh5', 'Kf5', 'Kh4', 'Qb3', 'Kh5', 'Qh3#'],
  },
  {
    id: 'level-5-capturing-the-pawn-can-also-draw',
    name: 'Level 5 — Capturing the Pawn Can Also Draw',
    techniqueSummary: 'Sometimes the queen CAN take the pawn — but if that leaves nothing but king against king, it is still just a draw, not a win.',
    distinctnessNote: 'A different, cleaner ending from Levels 2-3\'s ongoing corner shuffle: here White actually captures the pawn with check (Qxa2+), only for the king to recapture the queen immediately — insufficient material, a dead draw reached decisively rather than through repeated stalemate-avoidance.',
    startFen: 'K7/8/8/8/6Q1/8/p7/k7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Qg5', 'Kb1', 'Qg1+', 'Kb2', 'Qf2+', 'Kb1', 'Qxa2+', 'Kxa2'],
  },
  {
    id: 'level-6-one-more-rook-pawn-confirmation',
    name: 'Level 6 — One More Rook-Pawn Confirmation',
    techniqueSummary: 'One more rook-pawn fortress, with the attacking king starting closer than any level so far — still a draw.',
    distinctnessNote: 'Attacking king on b7, closer to the action than Levels 2-3\'s king — confirms once more that proximity doesn\'t break the corner fortress. Ends with Black\'s pawn actually promoting to a queen with check, a different resolution from Level 5\'s capture-and-recapture.',
    startFen: '8/1K6/8/3Q4/8/8/p7/k7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Ka8', 'Kb2', 'Qd2+', 'Kb1', 'Qd1+', 'Kb2', 'Qd4+', 'Kb1', 'Qf6', 'a1=Q+'],
  },
  {
    id: 'level-7-the-bishop-pawn-exception',
    name: 'Level 7 — The Bishop-Pawn Exception',
    techniqueSummary: 'The drawing corner isn\'t only for rook pawns — a bishop pawn can draw too, but only with the defending king on the one exact square that sets up the same stalemate trick.',
    distinctnessNote: 'A b-file (bishop) pawn rather than a rook pawn — a genuinely different, less commonly known drawing zone. Only 1 White move: check, and the reply is forced into the stalemate-adjacent square that holds the draw.',
    startFen: '1Q3K2/8/8/8/8/8/k1p5/8 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Qa8+', 'Kb2'],
  },
  {
    id: 'level-8-final-test',
    name: 'Level 8 — Final Test',
    techniqueSummary: 'White to move. What is the result?',
    distinctnessNote: 'Final test, no hints: the same bishop-pawn drawing shape as Level 7, but with the attacking king centralised instead of in the corner — confirming the draw depends on the defending king\'s exact square, not on where the attacking side\'s pieces happen to be.',
    startFen: '8/8/8/4K2Q/8/8/1p6/k7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Qh3', 'b1=Q'],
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
    id: 'queen-vs-pawn-7th',
    trackId: 'queen-and-fortress-endgames',
    title: 'Queen vs Pawn on the 7th',
    description: 'A queen usually wins against a pawn one step from queening — except for the rook-pawn and bishop-pawn corner fortresses, which draw by stalemate.',
    lines,
  });

  course.lines.forEach((line, i) => { line.name = LEVEL_SPECS[i].name; });

  generateQueenVsPawnCoachText(course);

  const outPath = 'static/courses/queen-vs-pawn-7th.json';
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
