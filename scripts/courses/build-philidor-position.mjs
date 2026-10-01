#!/usr/bin/env node
/**
 * scripts/courses/build-philidor-position.mjs
 *
 * The Philidor Position: a curated 8-level curriculum replacing the old
 * 22-level corpus.
 *
 * Data-quality finding during rebuild (not present in
 * reports/course-audit-excluding-pawn-endgames.md's summary, found by
 * checking actual king squares programmatically rather than trusting the
 * old corpus's own labels): 20 of the old corpus's 22 levels placed the
 * DEFENDING king on the 7th or 8th rank — the attacking side's home
 * territory — rather than anywhere near the pawn's own queening square,
 * clearly a generator defect (verified: `python3 -c "... b.king(...)"`
 * over every old line). Only 2 of the 22 (`third-rank-defense` and
 * `rook-pawn-corner`, now Levels 1 and 8) had a sensibly placed defending
 * king. Those 2 are reused verbatim below (already tablebase-correct,
 * buildExplicitLine re-verifies regardless). Every other level (2-7) is a
 * NEW position, hand-constructed to have a correctly-placed defending king
 * and verified move-by-move against the live tablebase via a throwaway
 * probe script before being written up here — not reused from the broken
 * corpus. One hand-built attempt (a b-file version of Level 5's pattern)
 * was tried and discarded after the probe showed a mid-line move actually
 * handed Black a win — a reminder that this geometry is delicate enough
 * that every new construction needs its own independent verification, not
 * just a file-shift of one that already worked.
 *
 * Curriculum, in order:
 *   1. The Third-Rank Rule — the core technique: rook on the 3rd rank
 *      (from the defender's own back rank) walls the attacking king off,
 *      while the defending king shelters near the queening square.
 *   2. Get the Rook to the Third Rank First — the rook starts on the back
 *      rank and has to travel; the defending king, already correctly
 *      placed, just needs to stay out of the way.
 *   3. The Critical Moment: Check From Behind Instead — once the pawn is
 *      already on the 6th rank, the rook can no longer hold the 3rd rank
 *      and switches to checking the attacking king from the side/rear.
 *   4. Rook Travel, on a New File — Level 2's idea reinforced, with the
 *      pawn pushed rather than the king manoeuvred as Black's try.
 *   5. The Critical Moment, on a New File — Level 3's idea reinforced.
 *   6. The Wall Holds However the King Shuffles — Level 1's idea
 *      reinforced with an explicit demonstration that the king's exact
 *      square doesn't matter once the wall is up.
 *   7. One More Rook-Travel Reinforcement — a third file confirming
 *      Levels 2/4's idea generalises.
 *   8. Final Test: The Rook-Pawn Corner Case — the whole technique still
 *      holds right in the corner, on the a-file. No hints.
 */

import { writeFileSync } from 'node:fs';
import { setTablebaseBackend, tablebase, saveTbCache, quitTablebase } from './lib/tablebase.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';
import { buildExplicitLine } from './lib/outflankingLine.mjs';
import { buildVariants } from './variants.mjs';
import { buildFacts } from './facts.mjs';
import { buildLineJson, buildCourseJson } from './output.mjs';
import { generatePhilidorCoachText } from './lib/philidorCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend('remote');

const LEVEL_SPECS = [
  {
    id: 'level-1-the-third-rank-rule',
    name: 'Level 1 — The Third-Rank Rule',
    techniqueSummary: 'A rook on the 3rd rank (counted from its own back rank) keeps the attacking king from ever crossing to help its pawn — the defending king just needs to stay out of the way near the queening square.',
    distinctnessNote: 'The course opener: rook already on the 3rd rank, defending king already correctly placed on e1, pawn only on the 5th (not yet critical). The baseline shape everything else in this course is a variation on.',
    startFen: '7r/8/4k3/4p3/8/R7/8/4K3 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kf1', 'Rb8', 'Kf2', 'Rb4', 'Ra7', 'Kf5', 'Ke3', 'Rb3+', 'Kf2', 'Rb2+', 'Kf3', 'Rb3+', 'Ke2', 'Kf4', 'Rh7', 'Rb2+'],
  },
  {
    id: 'level-2-get-the-rook-to-the-third-rank-first',
    name: 'Level 2 — Get the Rook to the Third Rank First',
    techniqueSummary: 'With the defending king already correctly placed, the only job left is walking the rook onto the 3rd rank before the attacking king can do anything about it.',
    distinctnessNote: 'Hand-constructed (not from the old corpus — see file header) to isolate ONE variable at a time: king already on e1, only the rook needs to travel (from a1 to a3). The old corpus never isolated this cleanly, since its "rook must travel" levels also had a badly-placed king.',
    startFen: '7r/8/8/4k3/4p3/8/8/R3K3 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Ra3', 'Kd4', 'Kd2', 'Kc4', 'Ke2'],
  },
  {
    id: 'level-3-the-critical-moment',
    name: 'Level 3 — The Critical Moment: Check From Behind Instead',
    techniqueSummary: 'Once the pawn reaches the 6th rank, the rook can no longer hold the 3rd rank at all — retreat it behind the action and start checking the attacking king from the side instead.',
    distinctnessNote: 'Hand-constructed (see file header) with a correctly-placed defending king this time, pawn already on the 6th. The rook\'s first move retreats all the way to a7, then gives repeated side checks (Ra4+, Ra5+, Ra6+) as the king tries to advance — the defining moment the whole course is named for.',
    startFen: '7r/8/4p3/4k3/8/R7/8/4K3 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Ra7', 'Kd4', 'Ra4+', 'Kd5', 'Ra5+', 'Kd6', 'Ra6+', 'Kd7'],
  },
  {
    id: 'level-4-rook-travel-on-a-new-file',
    name: 'Level 4 — Rook Travel, on a New File',
    techniqueSummary: 'Reinforces Level 2\'s idea on a new file: with the king already correctly placed, the rook just needs to reach the 3rd rank before the pawn causes any trouble.',
    distinctnessNote: 'Hand-constructed and tablebase-verified (see file header). c-file pawn, king already on c1. This time Black responds by pushing the pawn to c3 rather than manoeuvring the king — the rook simply captures it once it reaches the 3rd rank, a genuinely different resolution from Level 2\'s king-shuffle draw.',
    startFen: '7r/8/8/2k5/2p5/8/8/R1K5 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Ra3', 'c3', 'Kb1', 'Kd5', 'Rxc3'],
  },
  {
    id: 'level-5-the-critical-moment-on-a-new-file',
    name: 'Level 5 — The Critical Moment, on a New File',
    techniqueSummary: 'Reinforces Level 3\'s checking-from-behind idea on a new file.',
    distinctnessNote: 'Hand-constructed and tablebase-verified (see file header). d-file pawn already on the 6th, king already correctly placed on d1. Identical mechanism to Level 3 (retreat to the 7th rank, then repeated side checks) confirmed independently on a different file.',
    startFen: '7r/8/3p4/3k4/8/R7/8/3K4 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Ra7', 'Kc4', 'Ra4+', 'Kc5', 'Ra5+', 'Kc6', 'Ra6+', 'Kc7'],
  },
  {
    id: 'level-6-the-wall-holds-however-the-king-shuffles',
    name: 'Level 6 — The Wall Holds However the King Shuffles',
    techniqueSummary: 'With the wall already in place, the defending king can shuffle anywhere it likes near the queening square without ever breaking the draw.',
    distinctnessNote: 'Hand-constructed and tablebase-verified (see file header). c-file pawn on the 5th (not yet critical), rook already on the 3rd rank, king already correctly placed — the baseline Level 1 shape reinforced on a new file, with the king shuffling among four different safe squares (b1, b2, c2, d2) to prove none of them matter.',
    startFen: '7r/8/2k5/2p5/8/2R5/8/2K5 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kb1', 'Kb6', 'Kb2', 'Ka6', 'Kc2', 'Kb6', 'Kd2', 'Ka6'],
  },
  {
    id: 'level-7-the-common-failure',
    name: 'Level 7 — The Common Failure',
    techniqueSummary: 'Playing the winning side this time: the defending rook left the third rank one move too soon, and a rook-pawn race on the h-file wins it outright.',
    distinctnessNote: 'The only level in the course played from the attacking side, deliberately — it exists to show WHY leaving the third rank early loses, not just to assert it. Position reached one ply after the defender\'s mistake (the mirror image of Level 1\'s exact setup with the defending rook one square off the third rank, at a2 instead of a3): verified directly against Level 1\'s own root position that dropping off the rank there (Ra2 or Ra1) flips the result from draw to loss, while every rank-3 shuffle and every king move still draws. Rh8+ picks off the stray rook in three moves; the course\'s technical conversion from there is the same material-up win already covered elsewhere.',
    startFen: '4k3/r7/8/8/4P3/4K3/8/7R w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Rh8+', 'Kf7', 'Rh7+', 'Kf8', 'Rxa7'],
  },
  {
    id: 'level-8-final-test',
    name: 'Level 8 — Final Test: The Rook-Pawn Corner Case',
    techniqueSummary: 'White to move and draw.',
    distinctnessNote: 'Final test, no hints: the same third-rank technique right in the corner, on the a-file — reused verbatim from the old corpus\'s one other correctly-placed-king example (the only survivor besides Level 1).',
    startFen: '7r/8/k7/p7/8/1R6/8/K7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Ka2', 'Rc8', 'Rf3', 'Rc5', 'Rh3', 'Kb6', 'Rh7', 'Kb5', 'Rh3', 'Kb4', 'Rb3+', 'Kc4', 'Rh3', 'Rd5', 'Rh2', 'a4'],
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
    id: 'philidor-position',
    trackId: 'rook-endgames',
    title: 'The Philidor Position',
    description: 'The third-rank defense: hold a rook on the 3rd rank to keep the attacking king out, then switch to checking from behind once the pawn gets too close.',
    lines,
  });

  course.lines.forEach((line, i) => { line.name = LEVEL_SPECS[i].name; });

  generatePhilidorCoachText(course);

  const outPath = 'static/courses/philidor-position.json';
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
