#!/usr/bin/env node
/**
 * scripts/courses/build-bishop-vs-pawns.mjs
 *
 * Bishop vs Pawns: a curated 5-level curriculum replacing the old 22-level
 * corpus — 12 near-identical "right-coloured bishop draws vs a rook pawn"
 * levels (differing only by the bishop's starting square) and 10
 * material-flipped "win" levels that mixed two different mechanisms
 * without ever naming them separately (see
 * reports/course-audit-excluding-pawn-endgames.md).
 *
 * Colour-parity check done before selecting levels (the queening square
 * for a c-pawn, c8, is a LIGHT square): Levels using a dark-squared
 * defending bishop (a3, b2, b3, b4) can never stop it regardless of
 * placement — genuinely the wrong colour. Levels using a light-squared
 * bishop (d3, b5) still fail because the bishop is simply left
 * undefended and captured — sometimes by the pawn itself, not even the
 * king. These are two different failure modes and are taught as separate
 * levels here rather than picked arbitrarily.
 *
 * All five start positions and move lists are reused verbatim from the old
 * corpus — buildExplicitLine re-verifies every ply against the live
 * tablebase regardless.
 *
 * Curriculum, in order:
 *   1. The Right-Coloured Bishop Blockades — a bishop that covers the
 *      pawn's queening square holds a dead draw just by sitting there;
 *      the king alone eventually walks over and captures the pawn.
 *   2. The Bishop Can Reposition and Still Hold — the bishop starts off
 *      the critical diagonal and has to manoeuvre back onto it, proving
 *      the fortress isn't about one exact starting square.
 *   3. The Wrong-Coloured Bishop Can Never Help — same idea as Level 1,
 *      material flipped, but the defending bishop is the wrong colour
 *      for the (different) queening square — it was never going to
 *      matter what it did.
 *   4. Right Colour, But Simply Captured — a second, different failure:
 *      the bishop IS the right colour this time, but it's undefended,
 *      and White's own pawn captures it outright on the very first move.
 *   5. Final Test — the Level 3 wrong-colour pattern on a new position,
 *      no hints.
 */

import { writeFileSync } from 'node:fs';
import { setTablebaseBackend, tablebase, saveTbCache, quitTablebase } from './lib/tablebase.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';
import { buildExplicitLine } from './lib/outflankingLine.mjs';
import { buildVariants } from './variants.mjs';
import { buildFacts } from './facts.mjs';
import { buildLineJson, buildCourseJson } from './output.mjs';
import { generateBishopVsPawnsCoachText } from './lib/bishopVsPawnsCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend('remote');

const LEVEL_SPECS = [
  {
    id: 'level-1-the-right-coloured-bishop-blockades',
    name: 'Level 1 — The Right-Coloured Bishop Blockades',
    techniqueSummary: 'A bishop that controls the pawn\'s queening square holds a dead draw simply by existing — the king can even walk over and capture the pawn at leisure, with the bishop never needing to move at all.',
    distinctnessNote: 'The course opener. Bishop on a1, the exact corner the a-pawn queens on — it never moves once in this entire line. Only the king manoeuvres, eventually strolling over to take the pawn directly.',
    startFen: '8/8/8/8/8/k7/p1K5/B7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kc3', 'Ka4', 'Kc2', 'Kb4', 'Kd3', 'Ka5', 'Kc3', 'Kb6', 'Kb3', 'Ka6', 'Kxa2'],
  },
  {
    id: 'level-2-the-bishop-can-reposition-and-still-hold',
    name: 'Level 2 — The Bishop Can Reposition and Still Hold',
    techniqueSummary: 'The bishop doesn\'t need to start on the exact corner square — it can shuffle across the diagonal it belongs to and still cover the queening square whenever it matters.',
    distinctnessNote: 'Bishop starts on a4, off the a1-h8 diagonal\'s corner itself, and has to travel (Bc2-d3-e2-a6-b7-e4-a8-f3-e4) while the king barely helps (one king move, Kb2) — the opposite division of labour from Level 1, where the bishop never moved at all.',
    startFen: '8/8/8/8/B7/k7/p7/K7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Bc2', 'Kb4', 'Bd3', 'Ka5', 'Be2', 'Kb6', 'Ba6', 'Kc7', 'Bb7', 'Kd8', 'Be4', 'Ke8', 'Ba8', 'Kd7', 'Bf3', 'Kc7', 'Kb2', 'Kd6', 'Be4', 'Kc7'],
  },
  {
    id: 'level-3-the-wrong-coloured-bishop-can-never-help',
    name: 'Level 3 — The Wrong-Coloured Bishop Can Never Help',
    techniqueSummary: 'Material flipped: now White has the pawn and Black has a single defending bishop — but it\'s the wrong colour for this pawn\'s queening square, so it was never able to help no matter where it stood.',
    distinctnessNote: 'Queening square is c8 (light); this bishop is on a3, a dark square. It sits there the entire line, completely irrelevant, while White\'s king and pawn march home unopposed — the shortest win in the course.',
    startFen: '8/8/8/2P5/1k1K4/b7/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['c6', 'Kb5', 'c7', 'Kb6', 'c8=Q'],
  },
  {
    id: 'level-4-right-colour-but-simply-captured',
    name: 'Level 4 — Right Colour, But Simply Captured',
    techniqueSummary: 'A second way the defence fails: the bishop really is the right colour this time, but it\'s left undefended, and White\'s own pawn simply captures it on the first move.',
    distinctnessNote: 'A genuinely different failure mode from Level 3 — this bishop on d3 IS light-squared, the correct colour for c8. It just stands where the c-pawn itself can take it (cxd3) without any king help at all, then the resulting pawn marches home from a completely new file.',
    startFen: '8/8/8/8/8/3b4/2P5/1k1K4 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['cxd3', 'Kb2', 'Ke2', 'Ka3', 'Kf3', 'Ka4', 'Ke4', 'Kb5', 'Ke5', 'Kc5', 'd4+', 'Kb4', 'Kd6', 'Kc3', 'Ke5', 'Kb2', 'd5', 'Kc1', 'd6', 'Kc2'],
  },
  {
    id: 'level-5-one-more-right-coloured-confirmation',
    name: 'Level 5 — One More Right-Coloured Confirmation',
    techniqueSummary: 'One more confirmation of Level 1\'s idea, with the bishop starting on a different square of the same diagonal.',
    distinctnessNote: 'Bishop starts on a5 rather than a1 — still dark-squared, still holding the draw, this time needing three moves (two checks and a reposition) rather than sitting still, before the king finishes the job.',
    startFen: '8/8/8/B7/8/k7/p1K5/8 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Bb4+', 'Ka4', 'Bc3', 'Kb5', 'Kb2', 'a1=R'],
  },
  {
    id: 'level-6-the-wrong-colour-again',
    name: 'Level 6 — The Wrong Colour, Again',
    techniqueSummary: 'One more confirmation of Level 3\'s idea: a dark-squared bishop watching a light queening square was never going to matter, however the position develops.',
    distinctnessNote: 'Reinforces Level 3\'s wrong-colour mechanism with a longer, more realistic line (5 White moves instead of 3) — the bishop gives a check along the way, but it changes nothing about the outcome.',
    startFen: '8/8/8/2P1K3/1k6/b7/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['c6', 'Bb2+', 'Kd5', 'Ka4', 'Ke4', 'Bd4', 'c7', 'Bb6', 'c8=Q'],
  },
  {
    id: 'level-7-right-colour-captured-a-second-way',
    name: 'Level 7 — Right Colour, Captured a Second Way',
    techniqueSummary: 'A second example of Level 4\'s idea: the bishop really is the right colour, but again it\'s simply captured — this time directly by the pawn\'s own advance, which then marches all the way home.',
    distinctnessNote: 'Bishop on b3, light-squared (the correct colour for c8) — captured immediately by cxb3, the same mechanism as Level 4 but a different capturing pawn, and unlike Level 4\'s long king march, the pawn itself walks straight to promotion with check.',
    startFen: '8/8/8/8/8/1b6/2P5/1k1K4 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['cxb3', 'Kb2', 'b4', 'Kb3', 'b5', 'Kc4', 'b6', 'Kb3', 'Kc1', 'Ka4', 'Kc2', 'Ka5', 'b7', 'Kb5', 'b8=Q+'],
  },
  {
    id: 'level-8-final-test',
    name: 'Level 8 — Final Test',
    techniqueSummary: 'White to move and win.',
    distinctnessNote: 'Final test, no hints: the Level 3 wrong-colour pattern on a new position (same dark-squared a3 bishop, different king squares), to check it generalised rather than being memorised for one exact position.',
    startFen: '8/8/8/2P1K3/2k5/b7/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['c6', 'Kb5', 'c7', 'Kb4', 'Kd4', 'Kb5', 'c8=Q'],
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
    id: 'bishop-vs-pawns',
    trackId: 'minor-piece-endgames',
    title: 'Bishop vs Pawns',
    description: 'A bishop that controls the queening square holds a rook-pawn ending to a dead draw — but only if it is the right colour, and only if it is defended.',
    lines,
  });

  course.lines.forEach((line, i) => { line.name = LEVEL_SPECS[i].name; });

  generateBishopVsPawnsCoachText(course);

  const outPath = 'static/courses/bishop-vs-pawns.json';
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
