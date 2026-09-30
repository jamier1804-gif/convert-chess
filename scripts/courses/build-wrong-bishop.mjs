#!/usr/bin/env node
/**
 * scripts/courses/build-wrong-bishop.mjs
 *
 * The Wrong-Coloured Bishop: a curated 8-level curriculum replacing the old
 * 16-level corpus — 8 "dark bishop draws" and 8 "light bishop wins" that
 * were the exact same king-and-pawn setup, differing only by which of
 * several nearby squares the defending king started on (see
 * reports/course-audit-excluding-pawn-endgames.md: "A two-position idea
 * stretched to sixteen levels").
 *
 * All start positions and move lists are reused verbatim from the old
 * corpus — buildExplicitLine re-verifies every ply against the live
 * tablebase regardless. Since the underlying idea really is just one
 * contrast (bishop colour matches or doesn't match the queening corner),
 * the 8 levels are built as four consecutive contrast pairs — same king
 * squares, bishop colour flipped, result flipped — each pair on genuinely
 * different squares from the others, rather than diluting the idea with
 * unrelated filler.
 *
 * Curriculum, in order:
 *   1. Recognise the Wrong-Coloured Bishop — a bishop that can never
 *      control the queening corner (a8, here, is a dark square) cannot
 *      stop the defending king reaching a permanent fortress there.
 *   2. Flip the Bishop's Colour, Flip the Result — the identical king and
 *      pawn position, but with a light-squared bishop that DOES control
 *      a8, is a completely standard win.
 *   3. The Fortress Holds Near the Corner, Not Just On It — a different
 *      defending-king start square, showing the draw doesn't depend on one
 *      exact square.
 *   4. The Same King Squares, Now a Win — Level 3's contrast pair.
 *   5. A New Attacking King Square — a fresh draw configuration.
 *   6. The Same Squares Again, a Win — Level 5's contrast pair.
 *   7. One More Draw Before the Final Test — a last fresh draw configuration.
 *   8. Final Test — Level 7's contrast pair, no hints.
 */

import { writeFileSync } from 'node:fs';
import { setTablebaseBackend, tablebase, saveTbCache, quitTablebase } from './lib/tablebase.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';
import { buildExplicitLine } from './lib/outflankingLine.mjs';
import { buildVariants } from './variants.mjs';
import { buildFacts } from './facts.mjs';
import { buildLineJson, buildCourseJson } from './output.mjs';
import { generateWrongBishopCoachText } from './lib/wrongBishopCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend('remote');

const LEVEL_SPECS = [
  {
    id: 'level-1-recognise-the-wrong-coloured-bishop',
    name: 'Level 1 — Recognise the Wrong-Coloured Bishop',
    techniqueSummary: 'A rook pawn queening on a8 needs a bishop that controls a8 to win it — a dark-squared bishop never can, since a8 is a light square, so the defending king simply shelters in the corner forever.',
    distinctnessNote: 'The course opener. Dark-squared bishop, a8 is a light square the bishop can never reach — the defending king just shuffles near the corner and the position is a dead draw regardless of how White manoeuvres.',
    startFen: 'k7/8/8/8/8/P7/8/K1B5 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Bg5', 'Kb8', 'Be7', 'Kb7', 'Kb1', 'Ka6', 'Ka2', 'Kb5', 'Bd8', 'Ka6', 'Kb2', 'Ka7', 'Kc2', 'Ka8', 'Kb2', 'Kb7', 'Kc1', 'Ka7', 'Kd2', 'Kb7'],
  },
  {
    id: 'level-2-flip-the-bishops-colour-flip-the-result',
    name: 'Level 2 — Flip the Bishop\'s Colour, Flip the Result',
    techniqueSummary: 'The identical king and pawn position, but now with a bishop that DOES control the queening square, is a completely standard win — the defending king has nowhere safe to hide.',
    distinctnessNote: 'Exact same starting king squares and pawn as Level 1, only the bishop is light-squared instead of dark. A direct contrast pair: same position, one detail flipped, opposite result — the clearest possible demonstration of why the bishop\'s colour is the whole story.',
    startFen: 'k7/8/8/8/8/P7/8/K2B4 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Bf3+', 'Kb8', 'Ka2', 'Kc7', 'Bg4', 'Kd6', 'Bh5', 'Kd5', 'Ka1', 'Ke6', 'Bf3', 'Kf5', 'Be2', 'Ke6', 'Ka2', 'Kd6', 'Ba6', 'Kc7', 'Be2', 'Kb8'],
  },
  {
    id: 'level-3-the-fortress-holds-near-the-corner',
    name: 'Level 3 — The Fortress Holds Near the Corner, Not Just On It',
    techniqueSummary: 'The wrong-coloured-bishop draw isn\'t about one exact square — the defending king holds just as easily from anywhere nearby, as long as it can always get back to the corner.',
    distinctnessNote: 'Same dark-squared-bishop idea as Level 1, but the defending king starts on b7 instead of a8 — proving the fortress is a whole zone near the corner, not a single magic square, without simply repeating Level 1\'s exact position.',
    startFen: '8/1k6/8/8/8/P7/8/K1B5 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kb1', 'Kb6', 'Kb2', 'Ka7', 'Bg5', 'Kb6', 'Kc3', 'Kc5', 'Kd3', 'Kb5', 'Be7', 'Kb6', 'Bd8+', 'Kb5', 'Kc2', 'Ka4', 'Kb2', 'Kb5', 'Kb3', 'Kc6'],
  },
  {
    id: 'level-4-the-same-king-squares-now-a-win',
    name: 'Level 4 — The Same King Squares, Now a Win',
    techniqueSummary: 'The identical king positions from Level 3, but with the right-coloured bishop this time — a completely standard win, exactly like the Level 1/2 contrast.',
    distinctnessNote: 'Direct contrast pair with Level 3: same starting king squares (a1 vs b7), only the bishop colour changes, and the result flips from draw to win — the same demonstration as Levels 1-2, repeated on a new pair of squares.',
    startFen: '8/1k6/8/8/8/P7/8/K2B4 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Bb3', 'Kc8', 'Kb1', 'Kd8', 'Ba4', 'Ke7', 'Bb5', 'Ke6', 'Kc2', 'Kf5', 'a4', 'Ke5', 'Kd3', 'Kd5', 'Be8', 'Kd6', 'Ke3', 'Kd5', 'Ke2', 'Ke6'],
  },
  {
    id: 'level-5-a-new-attacking-king-square',
    name: 'Level 5 — A New Attacking King Square',
    techniqueSummary: 'The fortress draw holds just as well with the attacking king starting on a2 instead of a1 — one more confirmation that no single square is doing the work.',
    distinctnessNote: 'Dark-squared bishop again, but the attacking king now starts on a2 rather than a1 for the first time in the course — a genuinely different starting configuration reaching the identical fortress conclusion.',
    startFen: 'k7/8/8/8/8/P7/K7/2B5 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Bg5', 'Kb7', 'a4', 'Kc8', 'a5', 'Kb7', 'Ka3', 'Ka7', 'Bh4', 'Ka6', 'Kb4', 'Ka7', 'Be7', 'Kb7', 'Bc5', 'Kc8', 'a6', 'Kb8', 'Kc4', 'Ka8'],
  },
  {
    id: 'level-6-the-same-squares-again-a-win',
    name: 'Level 6 — The Same Squares Again, a Win',
    techniqueSummary: 'Level 5\'s exact king squares, with the right-coloured bishop instead — another completely standard win.',
    distinctnessNote: 'Direct contrast pair with Level 5: identical starting king squares (a2 vs a8), only the bishop colour changes. A third repetition of the core contrast, each time on genuinely new squares rather than a coordinate nudge.',
    startFen: 'k7/8/8/8/8/P7/K7/3B4 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kb2', 'Kb7', 'Kc2', 'Ka7', 'Kb2', 'Kb8', 'a4', 'Ka8', 'Kc1', 'Kb8', 'Bg4', 'Kc7', 'a5', 'Kb8', 'Kd2', 'Kc7', 'Bf5', 'Kb8', 'Be6', 'Kc7'],
  },
  {
    id: 'level-7-one-more-draw-before-the-final-test',
    name: 'Level 7 — One More Draw Before the Final Test',
    techniqueSummary: 'A last confirmation of the draw, with the defending king starting on b6 rather than any square seen so far.',
    distinctnessNote: 'Dark-squared bishop, defending king on b6 — a square not used in any earlier level, completing the pattern of varied defending-king squares before the final test switches to the winning side one last time.',
    startFen: '8/8/1k6/8/8/P7/8/K1B5 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kb1', 'Kc7', 'Ka1', 'Kb7', 'Ka2', 'Kb6', 'Bf4', 'Kb7', 'Bd2', 'Kb6', 'Kb3', 'Ka7', 'Bc3', 'Kb7', 'Bb2', 'Kc8', 'Bd4', 'Kc7', 'Kc4', 'Kc8'],
  },
  {
    id: 'level-8-final-test',
    name: 'Level 8 — Final Test',
    techniqueSummary: 'White to move and win.',
    distinctnessNote: 'Final test, no hints: Level 7\'s exact king squares (a1 vs b6), with the right-coloured bishop — completing that level\'s contrast pair and checking the winning technique generalised one last time.',
    startFen: '8/8/1k6/8/8/P7/8/K2B4 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Bb3', 'Ka5', 'a4', 'Kb6', 'Bd1', 'Kb7', 'Ka2', 'Ka8', 'a5', 'Kb7', 'Ka3', 'Kb8', 'Ba4', 'Kc7', 'Bd1', 'Kd6', 'Kb2', 'Ke6', 'Ka2', 'Kd6'],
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
    id: 'wrong-bishop',
    trackId: 'minor-piece-endgames',
    title: 'The Wrong-Coloured Bishop',
    description: 'A bishop that cannot control the pawn\'s queening square makes a rook-pawn ending a dead draw, however good the technique.',
    lines,
  });

  course.lines.forEach((line, i) => { line.name = LEVEL_SPECS[i].name; });

  generateWrongBishopCoachText(course);

  const outPath = 'static/courses/wrong-bishop.json';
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
