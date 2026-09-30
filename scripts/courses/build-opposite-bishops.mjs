#!/usr/bin/env node
/**
 * scripts/courses/build-opposite-bishops.mjs
 *
 * Opposite-Coloured Bishops: a curated 5-level curriculum replacing the old
 * 20-level corpus — 12 near-identical draws (one fortress shape, kings
 * nudged a square or two apart) and 8 "fortress break" wins split between
 * two genuinely different mechanisms that the old corpus never named
 * separately (see reports/course-audit-excluding-pawn-endgames.md).
 *
 * All five start positions and move lists are reused verbatim from the old
 * corpus — buildExplicitLine re-verifies every ply against the live
 * tablebase regardless.
 *
 * Curriculum, in order:
 *   1. The Fortress Draw — a defending bishop that can permanently
 *      blockade one key square in front of the pawn holds a dead draw,
 *      even down material, because the attacker's bishop (opposite
 *      colour) can never contest that square.
 *   2. The Fortress Holds However Deep the King Goes — same fortress,
 *      attacking king already deep in Black's position — proving the
 *      blockade doesn't care where the attacking king is.
 *   3. A Hanging Bishop Isn't a Fortress — the defending bishop is simply
 *      undefended; there is no fortress to speak of if it can just be
 *      captured.
 *   4. When the King Is Already Too Close — a second, different failure
 *      mode: the attacking king starts so close to the pawn that it
 *      queens before any fortress can even be set up.
 *   5. Final Test — the Level 4 pattern (king already close) on a new
 *      defending-king square, no hints.
 */

import { writeFileSync } from 'node:fs';
import { setTablebaseBackend, tablebase, saveTbCache, quitTablebase } from './lib/tablebase.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';
import { buildExplicitLine } from './lib/outflankingLine.mjs';
import { buildVariants } from './variants.mjs';
import { buildFacts } from './facts.mjs';
import { buildLineJson, buildCourseJson } from './output.mjs';
import { generateOppositeBishopsCoachText } from './lib/oppositeBishopsCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend('remote');

const LEVEL_SPECS = [
  {
    id: 'level-1-the-fortress-draw',
    name: 'Level 1 — The Fortress Draw',
    techniqueSummary: 'With bishops on opposite colours, a defending bishop that permanently blockades one key square in front of the pawn holds a dead draw — the attacker\'s own bishop can never contest that square.',
    distinctnessNote: 'The course opener. Dark-squared bishops for both sides, pawn on c4, straightforward starting king squares. The baseline fortress shape everything else in this course is a variation on.',
    startFen: '8/8/2k5/8/2P5/K7/8/bB6 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Bh7', 'Kc5', 'Kb3', 'Kc6', 'Kb4', 'Bd4', 'Bg6', 'Kb6', 'Be8', 'Bc5+', 'Kb3', 'Bf2', 'Ka3', 'Bg3', 'Bc6', 'Kc5', 'Bd5', 'Be1', 'Kb2', 'Kd4'],
  },
  {
    id: 'level-2-the-fortress-holds-however-deep',
    name: 'Level 2 — The Fortress Holds However Deep the King Goes',
    techniqueSummary: 'The exact same fortress holds no matter how deep the attacking king marches into enemy territory — the blockading square is the whole story, not the kings\' positions.',
    distinctnessNote: 'Same pawn and bishop setup as Level 1, but both kings start much further advanced (attacking king already on a5, defending king tucked on c8) — proving the draw doesn\'t depend on the exact king squares Level 1 happened to use.',
    startFen: '2k5/8/8/K7/2P5/8/8/bB6 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kb6', 'Bc3', 'Kc6', 'Be1', 'Bh7', 'Bg3', 'Bg6', 'Bc7', 'Be4', 'Bg3', 'Bg2', 'Be1', 'Bd5', 'Bb4', 'Be4', 'Ba5', 'Bh1', 'Kd8', 'c5', 'Kc8'],
  },
  {
    id: 'level-3-a-hanging-bishop-isnt-a-fortress',
    name: 'Level 3 — A Hanging Bishop Isn\'t a Fortress',
    techniqueSummary: 'A fortress only exists if the blockading bishop is actually defended — an undefended one just gets captured, and then it\'s a completely ordinary win.',
    distinctnessNote: 'Same pawn and bishops as Levels 1-2, but the defending bishop on a1 is simply hanging with nothing covering it. The very first move takes it outright, and the position is never a fortress at all.',
    startFen: '8/8/2k5/8/2P5/8/K7/bB6 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kxa1', 'Kc5', 'Ba2', 'Kc6', 'Bb3', 'Kc5', 'Kb1', 'Kd4', 'Kb2', 'Kd3', 'c5', 'Kd4', 'c6', 'Ke5', 'Bd1', 'Ke4', 'Bb3', 'Kf4', 'Kc3', 'Kg4'],
  },
  {
    id: 'level-4-when-the-king-is-already-too-close',
    name: 'Level 4 — When the King Is Already Too Close',
    techniqueSummary: 'A second way the fortress fails: if the attacking king is already close enough to the pawn, it queens before any blockade can matter, defending bishop or not.',
    distinctnessNote: 'A completely different failure mode from Level 3 — here the defending bishop on a1 is never even touched. The attacking king simply escorts the pawn home in 4 moves flat; the fortress never gets a chance to exist.',
    startFen: '3k4/8/3K4/2P5/8/8/8/bB6 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['c6', 'Kc8', 'Bf5+', 'Kd8', 'c7+', 'Ke8', 'c8=Q+'],
  },
  {
    id: 'level-5-one-more-fortress-to-confirm-it',
    name: 'Level 5 — One More Fortress to Confirm It',
    techniqueSummary: 'A final confirmation of the fortress draw, with both kings starting further apart than in Levels 1-2.',
    distinctnessNote: 'Same dark/light bishop pair as Levels 1-2, but with the attacking king on a4 and the defending king on c7 — a fresh combination not used before, reinforcing that the fortress doesn\'t depend on the exact starting squares.',
    startFen: '8/2k5/8/8/K1P5/8/8/bB6 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kb4', 'Bd4', 'Kb5', 'Kd7', 'Bc2', 'Kc7', 'c5', 'Be5', 'Kc4', 'Bg3', 'Bb3', 'Bh4', 'Kc3', 'Bf6+', 'Kc4', 'Kd7', 'Kd5', 'Kc7', 'Ba4', 'Bg7'],
  },
  {
    id: 'level-6-a-hanging-bishop-again',
    name: 'Level 6 — A Hanging Bishop Again',
    techniqueSummary: 'One more confirmation of Level 3\'s idea: an undefended blockading bishop is captured for free, from a different defending-king square.',
    distinctnessNote: 'Reinforces Level 3\'s "hanging bishop" mechanism with the defending king on c8 instead of c6 — same first move (Kxa1), different follow-up king march.',
    startFen: '2k5/8/8/8/2P5/8/K7/bB6 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kxa1', 'Kc7', 'Bf5', 'Kb7', 'Bh7', 'Kb6', 'Kb1', 'Ka5', 'Kc2', 'Kb6', 'Bg6', 'Kc7', 'Kc1', 'Kd7', 'Bf5+', 'Kc7', 'Kd1', 'Kb7', 'Bg6', 'Kc8'],
  },
  {
    id: 'level-7-check-first-then-capture',
    name: 'Level 7 — Check First, Then Capture',
    techniqueSummary: 'Sometimes the hanging bishop isn\'t capturable immediately — a check first can force the king away or gain the tempo needed before taking it.',
    distinctnessNote: 'A genuinely different sequence from Levels 3 and 6: here the bishop moves to e4 with check FIRST, and only after the king responds does Kxb2 actually win the piece — a two-step version of the "deal with the hanging bishop" idea, on a different starting bishop square (c2, not b1).',
    startFen: '8/1k6/8/8/2P5/8/KbB5/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Be4+', 'Kb8', 'Kxb2', 'Kc8', 'Kc3', 'Kd8', 'Bd3', 'Kd7', 'Kb4', 'Kc6', 'Ka3', 'Kb7', 'c5', 'Kc6', 'Kb4', 'Kd7', 'Bc4', 'Ke8', 'Bf1', 'Kf8'],
  },
  {
    id: 'level-8-final-test',
    name: 'Level 8 — Final Test',
    techniqueSummary: 'White to move and win.',
    distinctnessNote: 'Final test, no hints: the Level 4 pattern (attacking king already close enough that the fortress never forms) on a new defending-king square, to check it generalised.',
    startFen: '1k6/8/3K4/2P5/8/8/8/bB6 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['c6', 'Bd4', 'c7+', 'Kb7', 'Kd7', 'Ka6', 'Bd3+', 'Ka5', 'c8=Q'],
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
    id: 'opposite-bishops',
    trackId: 'minor-piece-endgames',
    title: 'Opposite-Coloured Bishops',
    description: 'A defended blockading bishop on the right colour can hold a fortress draw against an extra pawn — but only if the fortress ever actually gets to form.',
    lines,
  });

  course.lines.forEach((line, i) => { line.name = LEVEL_SPECS[i].name; });

  generateOppositeBishopsCoachText(course);

  const outPath = 'static/courses/opposite-bishops.json';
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
