#!/usr/bin/env node
/**
 * scripts/courses/build-vancura-position.mjs
 *
 * The Vancura Position (Side-Check Defence): a curated 4-level curriculum
 * replacing the old 13-level corpus — all 13 were the same mechanism
 * (attack the enemy pawn from the side, force the attacking rook in front
 * of it to shield it, give checks from a safe distance) differing only by
 * file and how far the pawn had advanced (see
 * reports/course-audit-excluding-pawn-endgames.md).
 *
 * All four start positions and move lists are reused verbatim from the old
 * corpus — buildExplicitLine re-verifies every ply against the live
 * tablebase regardless.
 *
 * Curriculum, in order:
 *   1. The Side-Check Defence — the core idea: attack the pawn from the
 *      side, forcing the attacking rook in front to shield it, then check
 *      the king from a safe distance while your own king comes over.
 *   2. Pawn About to Queen, Same Defence — the identical idea still holds
 *      even with the pawn one step from promoting.
 *   3. Checking From a Safe Distance — the rook must keep at least two
 *      squares between itself and the attacking king, repositioning
 *      whenever that gap closes, or the checks stop working.
 *   4. Final Test — the same defence on a new file, no hints.
 */

import { writeFileSync } from 'node:fs';
import { setTablebaseBackend, tablebase, saveTbCache, quitTablebase } from './lib/tablebase.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';
import { buildExplicitLine } from './lib/outflankingLine.mjs';
import { buildVariants } from './variants.mjs';
import { buildFacts } from './facts.mjs';
import { buildLineJson, buildCourseJson } from './output.mjs';
import { generateVancuraCoachText } from './lib/vancuraCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend('remote');

const LEVEL_SPECS = [
  {
    id: 'level-1-the-side-check-defence',
    name: 'Level 1 — The Side-Check Defence',
    techniqueSummary: 'Attacking a pawn from the side forces the defending rook to stay directly in front of it to shield it — which lets the attacking rook check the enemy king from a safe distance instead, while its own king comes over to help.',
    distinctnessNote: 'The course opener. e-file pawn on its 6th rank, the attacking rook already forced in front to shield it. The baseline shape everything else in this course is a variation on.',
    startFen: '8/4r3/1R2p3/4k3/8/8/8/7K w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kg2', 'Kf5', 'Kf1', 'Ra7', 'Ke2', 'Ke5', 'Kf3', 'Ra3+', 'Ke2', 'Ra2+', 'Ke3', 'Ra3+', 'Kd2', 'Ra8', 'Rb4', 'Ra2+'],
  },
  {
    id: 'level-2-pawn-about-to-queen',
    name: 'Level 2 — Pawn About to Queen, Same Defence',
    techniqueSummary: 'The identical side-check idea holds even with the pawn one step from promoting — the defending rook is still pinned to shielding it, and checks from the side still hold the draw.',
    distinctnessNote: 'c-file pawn already on the 7th rank, about to queen — proving the technique doesn\'t depend on catching the pawn early. Different file and timing from Level 1, same underlying mechanism.',
    startFen: '2r5/2p3R1/2k5/8/8/8/8/K7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kb2', 'Kd6', 'Rh7', 'Kc6', 'Kb3', 'Re8', 'Kb4', 'Re5', 'Rh6+', 'Kd5', 'Rh1', 'Rf5', 'Rd1+', 'Kc6', 'Rg1', 'Kb6'],
  },
  {
    id: 'level-3-checking-from-a-safe-distance',
    name: 'Level 3 — Checking From a Safe Distance',
    techniqueSummary: 'The checking rook has to keep enough distance from the attacking king — if the king gets too close, reposition the rook further away rather than letting it be driven off entirely.',
    distinctnessNote: 'b-file pawn on its 6th. The defending king repeatedly closes in on the checking rook (Ka4, Ka5), forcing it to reposition (Rg5+-Rg4+-Rg5+) rather than simply staying put — a distance-management nuance the other levels do not emphasise as clearly.',
    startFen: '8/1r6/1p4R1/1k6/8/8/8/K7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kb2', 'Rf7', 'Rg5+', 'Ka4', 'Rg4+', 'Ka5', 'Rg5+', 'b5', 'Rg3', 'Rc7', 'Rf3', 'Rb7', 'Ra3+', 'Kb6', 'Rf3', 'Rh7'],
  },
  {
    id: 'level-4-the-defence-works-even-earlier',
    name: 'Level 4 — The Defence Works Even Earlier',
    techniqueSummary: 'The side-check idea doesn\'t require waiting for the pawn to reach the 6th rank — it works just as well while the pawn is still further back.',
    distinctnessNote: 'c-file pawn on only its 5th rank — the earliest-stage pawn in the course. Proves the defence isn\'t a last-resort trick for an advanced pawn; it holds from the moment the rook can attack from the side at all.',
    startFen: '8/8/2r5/2p5/2k5/6R1/8/K7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kb2', 'Rc7', 'Rg4+', 'Kb5', 'Rg3', 'Ra7', 'Rh3', 'Kb4', 'Rh6', 'Rd7', 'Kc2', 'Rg7', 'Rh4+', 'c4', 'Rh2', 'Re7'],
  },
  {
    id: 'level-5-the-same-idea-on-the-kingside',
    name: 'Level 5 — The Same Idea on the Kingside',
    techniqueSummary: 'The exact same defence works just as well on the kingside as it did on the queenside or centre files in the earlier levels.',
    distinctnessNote: 'f-file pawn — the first kingside example in the course, all previous levels having used central or queenside files. Confirms the mechanism doesn\'t depend on which side of the board the pawn is on.',
    startFen: '8/5r2/5p2/5k2/1R6/8/8/7K w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kg2', 'Ra7', 'Rb5+', 'Kg4', 'Rc5', 'Ra2+', 'Kf1', 'Kg3', 'Rc3+', 'Kg4', 'Rc1', 'Rh2', 'Rc4+', 'Kg5', 'Ra4', 'Rb2'],
  },
  {
    id: 'level-6-pawn-about-to-queen-a-second-file',
    name: 'Level 6 — Pawn About to Queen, a Second File',
    techniqueSummary: 'Once again, the pawn reaching the 7th rank changes nothing about the underlying defence.',
    distinctnessNote: 'd-file pawn on the 7th, reinforcing Level 2\'s "about to queen" idea on a different file — a deliberate repeat of the timing concept rather than a new mechanism, since that timing point is worth seeing more than once.',
    startFen: '3r4/3p4/3k4/6R1/8/8/8/K7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kb1', 'Rh8', 'Rg7', 'Rh4', 'Kc2', 'Rh3', 'Rg5', 'Kc6', 'Rg2', 'Rh5', 'Rg1', 'Rh6', 'Rg7', 'Kd6', 'Rg4', 'Kc5'],
  },
  {
    id: 'level-7-managing-distance-on-a-new-file',
    name: 'Level 7 — Managing Distance on a New File',
    techniqueSummary: 'The same safe-checking-distance idea from Level 3 applies here too, on a different file and an earlier-stage pawn.',
    distinctnessNote: 'b-file pawn on only its 5th rank, reinforcing Level 3\'s distance-management idea (Rg4+/Rh4/Rh3+ repositioning as the king approaches) in a genuinely different position rather than a coordinate nudge of Level 3 itself.',
    startFen: '8/8/1r6/1p4R1/1k6/8/8/K7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Ka2', 'Rd6', 'Rg4+', 'Kc3', 'Rh4', 'Rb6', 'Kb1', 'b4', 'Rh3+', 'Kd4', 'Kb2', 'Rd6', 'Kb3', 'Rb6', 'Rh1', 'Rb5'],
  },
  {
    id: 'level-8-final-test',
    name: 'Level 8 — Final Test',
    techniqueSummary: 'White to move and draw.',
    distinctnessNote: 'Final test, no hints: the Level 1 side-check defence on a new file, to check it generalised rather than being memorised for one exact position.',
    startFen: '8/3r4/3p4/3k4/6R1/8/8/K7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kb1', 'Re7', 'Kc2', 'Rf7', 'Kc3', 'Rf3+', 'Kc2', 'Kc5', 'Kd2', 'Rf1', 'Rg2', 'Rh1', 'Rg4', 'Rh3', 'Re4', 'Ra3'],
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
    id: 'vancura-position',
    trackId: 'rook-endgames',
    title: 'The Vancura Position',
    description: 'Attack the pawn from the side to pin the enemy rook in front of it, then check the attacking king from a safe distance while your own king comes over.',
    lines,
  });

  course.lines.forEach((line, i) => { line.name = LEVEL_SPECS[i].name; });

  generateVancuraCoachText(course);

  const outPath = 'static/courses/vancura-position.json';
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
