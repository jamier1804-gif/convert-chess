#!/usr/bin/env node
/**
 * scripts/courses/build-knight-vs-pawns.mjs
 *
 * Knight vs Pawns: a curated 6-level curriculum replacing the old 26-level
 * corpus — 12 near-identical "knight blockades a lone rook pawn" draws
 * differing only by which square the knight starts on, 4 similar "knight
 * hunts the pawn down for mate" wins, then 10 material-flipped levels
 * where a lone defending knight fails to stop White's pawn (9 of which were
 * simply "the knight is undefended, capture it") — see
 * reports/course-audit-excluding-pawn-endgames.md.
 *
 * All six start positions and move lists are reused verbatim from the old
 * corpus — buildExplicitLine re-verifies every ply against the live
 * tablebase regardless.
 *
 * Curriculum, in order:
 *   1. The Basic Blockade — a lone knight and king next to a rook pawn is
 *      often a dead draw; White has no way to force anything.
 *   2. Getting the Knight Into Position — the knight has to actively
 *      travel to the blockading square, then the king finishes the job by
 *      capturing the pawn outright.
 *   3. Blockading From the Corner Itself — the knight sits on the
 *      queening square the whole time while the king does the work of
 *      shepherding the position to a draw.
 *   4. When the Blockade Turns Into Mate — the exact same knight-and-king
 *      combination can sometimes force checkmate outright, when the
 *      defending king is trapped in the corner by its own pawn.
 *   5. A Hanging Defender Isn't a Fortress — material flipped: White has
 *      the pawn, Black has an undefended knight trying to stop it. It's
 *      simply captured.
 *   6. Final Test — material flipped again, no hints: the defending knight
 *      survives this time, but starts too far away to get back in time.
 *
 * Design note (checked, not asserted): Levels 1 and 3 both end with Black
 * promoting to a rook rather than a queen. This is NOT a forced
 * underpromotion trick — verified via the live tablebase that a1=Q reaches
 * the identical draw category as a1=R in both cases (a king+knight vs
 * king+queen fortress, the promotion choice doesn't matter). CoachText
 * below is written to never claim otherwise.
 */

import { writeFileSync } from 'node:fs';
import { setTablebaseBackend, tablebase, saveTbCache, quitTablebase } from './lib/tablebase.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';
import { buildExplicitLine } from './lib/outflankingLine.mjs';
import { buildVariants } from './variants.mjs';
import { buildFacts } from './facts.mjs';
import { buildLineJson, buildCourseJson } from './output.mjs';
import { generateKnightVsPawnsCoachText } from './lib/knightVsPawnsCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend('remote');

const LEVEL_SPECS = [
  {
    id: 'level-1-the-basic-blockade',
    name: 'Level 1 — The Basic Blockade',
    techniqueSummary: 'A lone king and knight next to a rook pawn on the edge of the board is often a dead draw — there is simply no way to force a win.',
    distinctnessNote: 'The course opener. Knight already on b2, right next to the pawn. Shortest line in the course (2 White decisions): sidestep once, and the position holds no matter what Black promotes to.',
    startFen: '8/8/8/8/8/k7/pNK5/8 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Nc4+', 'Kb4', 'Kb2', 'a1=R'],
  },
  {
    id: 'level-2-getting-the-knight-into-position',
    name: 'Level 2 — Getting the Knight Into Position',
    techniqueSummary: 'When the knight starts away from the pawn, march it and the king into position first — it can take several moves, and there is no rush.',
    distinctnessNote: 'Knight starts on b3, further from the pawn than Level 1. This is the only level where the pawn is actually captured outright (Kxa1) rather than simply promoted into a fortress — a genuinely different resolution, not just a longer version of Level 1.',
    startFen: '8/8/8/8/8/kN6/p1K5/8 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kc3', 'Ka4', 'Kc4', 'Ka3', 'Na1', 'Kb2', 'Kd3', 'Kc1', 'Ke2', 'Kb1', 'Kd3', 'Kxa1', 'Kc2'],
  },
  {
    id: 'level-3-blockading-from-the-corner-itself',
    name: 'Level 3 — Blockading From the Corner Itself',
    techniqueSummary: 'The knight can also just sit directly on the queening square from the very start — then the king\'s job is simply to keep the defending king from ever helping its pawn.',
    distinctnessNote: 'Knight starts on a1, the queening square itself, for the whole line — the king does all the work here (a long march: Kc3-c4-c5-c6-d5, 6 White decisions), a different division of labour from Levels 1-2 where the knight had to travel.',
    startFen: '8/8/8/8/8/k7/p1K5/N7 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kc3', 'Ka4', 'Kc4', 'Ka5', 'Kc5', 'Ka6', 'Kc6', 'Ka5', 'Kd5', 'Kb5', 'Nc2', 'a1=R'],
  },
  {
    id: 'level-4-when-the-blockade-turns-into-mate',
    name: 'Level 4 — When the Blockade Turns Into Mate',
    techniqueSummary: 'With the defending king trapped in the corner by its own pawn, the exact same knight-and-king setup can force checkmate instead of just a draw.',
    distinctnessNote: 'Only 3 White moves — the shortest win in the course. The defending king is already boxed into a1 with its own pawn blocking a2, so Nb3 is mate rather than merely holding the position.',
    startFen: '8/8/8/8/8/p1KN4/k7/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kc2', 'Ka1', 'Nc1', 'a2', 'Nb3#'],
  },
  {
    id: 'level-5-a-hanging-defender-isnt-a-fortress',
    name: 'Level 5 — A Hanging Defender Isn\'t a Fortress',
    techniqueSummary: 'A knight only blockades a pawn if nothing can simply take it — an undefended knight in the pawn\'s path achieves nothing at all.',
    distinctnessNote: 'Material flipped for the first time: White has the pawn, Black has a single knight trying to stop it, and that knight is simply undefended. Capturing it directly clears the way completely.',
    startFen: '8/8/1n6/P1K5/k7/8/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['axb6', 'Kb3', 'b7', 'Kc2', 'Kd4', 'Kd1', 'b8=Q'],
  },
  {
    id: 'level-6-a-longer-march-into-position',
    name: 'Level 6 — A Longer March Into Position',
    techniqueSummary: 'The knight can hold the draw even starting quite far from the pawn — it just takes a few extra moves to arrive, with no danger in the delay.',
    distinctnessNote: 'Knight starts on a5, further from the pawn than any draw level so far. Reinforces Level 2\'s "getting the knight into position" idea with a different, more extreme starting square, before the final test.',
    startFen: '8/8/8/N7/8/k7/p1K5/8 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Nc4+', 'Kb4', 'Kb2', 'Kc5', 'Nd2', 'Kd4', 'Kxa2'],
  },
  {
    id: 'level-7-a-longer-path-to-the-same-mate',
    name: 'Level 7 — A Longer Path to the Same Mate',
    techniqueSummary: 'The exact same mating idea from Level 4 still works even when the knight starts much further away and needs several moves to get into its mating square.',
    distinctnessNote: 'Knight starts on b1 rather than already being close to the action, needing a 5-move journey (Nd2-e4-c5-d3-c1) before delivering the identical Nb3# idea as Level 4 — reinforcing that the mate is about the final geometry, not the knight\'s starting square.',
    startFen: '8/8/8/8/8/p1K5/k7/1N6 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kc2', 'Ka1', 'Nd2', 'Ka2', 'Ne4', 'Ka1', 'Nc5', 'Ka2', 'Nd3', 'Ka1', 'Nc1', 'a2', 'Nb3#'],
  },
  {
    id: 'level-8-final-test',
    name: 'Level 8 — Final Test',
    techniqueSummary: 'White to move and win.',
    distinctnessNote: 'Final test, no hints: material flipped again, but this time the defending knight is NOT simply hanging — it starts on d8, too far from the action to ever get back and blockade the pawn in time. A genuinely different failure mode from Level 5\'s free capture.',
    startFen: '3n4/8/8/P1K5/k7/8/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['a6', 'Ne6+', 'Kb6', 'Nd4', 'a7', 'Kb3', 'Kc5', 'Kc3', 'a8=Q'],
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
    id: 'knight-vs-pawns',
    trackId: 'minor-piece-endgames',
    title: 'Knight vs Pawns',
    description: 'A lone knight can blockade a rook pawn into a dead draw, or even mate with it — but only if it isn\'t just hanging.',
    lines,
  });

  course.lines.forEach((line, i) => { line.name = LEVEL_SPECS[i].name; });

  generateKnightVsPawnsCoachText(course);

  const outPath = 'static/courses/knight-vs-pawns.json';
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
