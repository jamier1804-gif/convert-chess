#!/usr/bin/env node
/**
 * scripts/courses/build-rook-behind-the-passed-pawn.mjs
 *
 * Rook Behind the Passed Pawn (Tarrasch's Rule): a curated 6-level
 * curriculum replacing the old 22-level corpus — 18 of those 22 were the
 * identical "rook already behind a 4th-rank pawn vs a bare king" drill,
 * differing only by file and starting square (see
 * reports/course-audit-excluding-pawn-endgames.md).
 *
 * All six start positions and move lists are reused verbatim from the old
 * corpus — they were already tablebase-correct; buildExplicitLine below
 * re-verifies every ply against the live tablebase regardless.
 *
 * Curriculum, in order:
 *   1. Why the Rook Belongs Behind — the defending rook's side checks are
 *      simply shielded by White's own rook sitting on the same file.
 *   2. The Basic March — push the pawn, dodge the rook out of check range
 *      when needed, ignore a defending king that can't get there in time.
 *   3. Get Behind First — reposition the rook onto the pawn's file BEFORE
 *      advancing, even at the cost of several tempi.
 *   4. Checks From Behind — a defending rook checks along ranks instead of
 *      blockading; the king simply walks up the board, away from the
 *      checks, while the pawn keeps advancing.
 *   5. A Race With Real King Work — the defending king gets close enough to
 *      the queening corner that White's own king has to come over and help
 *      cut it off, not just watch from a distance.
 *   6. Final Test — the Level 2 pattern (march + one rook dodge) on a new
 *      file, no hints, to check it generalised.
 */

import { writeFileSync } from 'node:fs';
import { setTablebaseBackend, tablebase, saveTbCache, quitTablebase } from './lib/tablebase.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';
import { buildExplicitLine } from './lib/outflankingLine.mjs';
import { buildVariants } from './variants.mjs';
import { buildFacts } from './facts.mjs';
import { buildLineJson, buildCourseJson } from './output.mjs';
import { generateRookBehindCoachText } from './lib/rookBehindCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend('remote');

const LEVEL_SPECS = [
  {
    id: 'level-1-why-the-rook-belongs-behind',
    name: 'Level 1 — Why the Rook Belongs Behind',
    techniqueSummary: 'A rook standing behind its own passed pawn shields it from checks along that file — the defending rook can check all day and it changes nothing.',
    distinctnessNote: 'The course opener: pawn already on the 6th with White\'s rook right behind it on the same file, Black has a rook trying to check from the side. Shortest line in the course (2 White moves) — the whole point is that the checking rook is simply irrelevant here.',
    startFen: '8/1P6/1R6/2k5/8/8/8/K6r w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Rb1', 'Rh8', 'b8=Q'],
  },
  {
    id: 'level-2-the-basic-march',
    name: 'Level 2 — The Basic March',
    techniqueSummary: 'With the rook already behind the pawn, push steadily and shuffle the rook out of the king\'s reach whenever it gets close — the defending king on its own is never fast enough.',
    distinctnessNote: 'Bare defending king, d-file pawn on the 4th. Needs one rook dodge (Rf2) before advancing, since the king starts close enough to matter — the first level where the shuffle is a reaction to something, not just shown once for its own sake.',
    startFen: '8/8/8/8/3P2k1/8/3R4/6K1 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Rf2', 'Kh5', 'd5', 'Kg4', 'd6', 'Kh5', 'd7', 'Kg4', 'd8=Q'],
  },
  {
    id: 'level-3-get-behind-first',
    name: 'Level 3 — Get Behind First',
    techniqueSummary: 'Before pushing at all, get the rook onto the pawn\'s own file, behind it — spending several moves on this first is still faster than pushing early and getting the rook stuck in front.',
    distinctnessNote: 'The rook starts on the wrong file entirely (a1, not g-file) and its own king is standing on b1, blocking the only path there — the king has to step aside before the rook can reach g1, directly behind the pawn, and only then does the pawn start moving. The only level where the rook is not already behind at the start.',
    startFen: '8/8/8/8/1k4P1/8/8/RK6 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kc2', 'Kc4', 'Rg1', 'Kb4', 'g5', 'Kc4', 'g6', 'Kb4', 'g7', 'Kc4', 'g8=Q'],
  },
  {
    id: 'level-4-checks-from-behind',
    name: 'Level 4 — Checks From Behind',
    techniqueSummary: 'A defending rook checking from behind along the ranks cannot actually stop anything — walk the king up the board, away from each check, and keep the pawn moving.',
    distinctnessNote: 'First level where the DEFENDING side has the rook instead of a bare king, and it checks repeatedly (Rf8+, Re8+, Rh1+, Rc1+, Rg4+) rather than blockading. Different mechanism from Level 1\'s "checks are shielded" idea: here there is no shielding rook on the file, so the king itself has to keep walking into safety each time.',
    startFen: 'r7/8/8/3P4/8/8/3R4/k5K1 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kf2', 'Rf8+', 'Ke1', 'Re8+', 'Kd1', 'Rh8', 'd6', 'Rh1+', 'Kc2', 'Rc1+', 'Kd3', 'Rg1', 'Ke4', 'Rg4+', 'Kf5', 'Rg8'],
  },
  {
    id: 'level-5-a-race-with-real-king-work',
    name: 'Level 5 — The Blockade That Can\'t Hold',
    techniqueSummary: 'A lone king can plant itself right in front of the pawn, but it has no other piece to shuffle — any quiet waiting move forces it to step aside again next turn, so the blockade only ever buys one move.',
    distinctnessNote: 'The defending king actually reaches the queening square (g8) and blockades it directly, unlike every earlier level where it never gets close enough to matter. Rather than needing anything clever, this shows why that blockade is empty: with no other piece to move, the king is automatically in zugzwang, so any safe king move of White\'s own forces it off again and the pawn queens next.',
    startFen: '8/8/8/3k4/6P1/8/6R1/1K6 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['g5', 'Ke6', 'g6', 'Kf6', 'g7', 'Kf7', 'Kc2', 'Kg8', 'Kd3', 'Kh7', 'g8=Q'],
  },
  {
    id: 'level-6-the-technique-holds-on-the-rook-file-too',
    name: 'Level 6 — The Technique Holds on the Rook File Too',
    techniqueSummary: 'Even on the extreme edge of the board — the a-file, where the pawn queens right in the corner — the exact same rook-behind technique applies without any special adjustment.',
    distinctnessNote: 'a-file pawn — the other rook file, not yet seen in this course (Level 3\'s h-file was the only edge case so far). Confirms the technique generalises to both edges of the board, not just the kingside corner.',
    startFen: '8/8/8/8/P4k2/8/R7/6K1 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['a5', 'Kg3', 'a6', 'Kg4', 'a7', 'Kf3', 'Ra5', 'Kf4', 'a8=Q'],
  },
  {
    id: 'level-7-the-pawn-is-not-always-the-point',
    name: 'Level 7 — The Pawn Is Not Always the Point',
    techniqueSummary: 'Sometimes the defending king manages to reach the pawn itself — but by then White\'s king and rook are already active enough that king and rook against a bare king is just a simple win on its own.',
    distinctnessNote: 'b-file pawn. Unlike every other level, the defending king actually reaches and captures White\'s pawn at the very end (Kxb6) — and it doesn\'t matter, because the position has long since become a completely won king-and-rook ending regardless of the original pawn\'s fate.',
    startFen: '8/8/8/8/1P4k1/8/1R6/6K1 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kh2', 'Kg5', 'Ra2', 'Kf6', 'Ra7', 'Kf5', 'Ra5+', 'Ke6', 'b5', 'Ke5', 'Kg1', 'Kd6', 'Ra2', 'Kc5', 'b6', 'Kxb6'],
  },
  {
    id: 'level-8-rook-behind-the-enemy-pawn',
    name: 'Level 8 — Rook Behind the Enemy Pawn',
    techniqueSummary: 'Tarrasch\'s Rule works for the opponent\'s passed pawn too: a rook on the far side of it, behind where it came from, attacks it at maximum range — but grabbing it outright loses the rook to the adjacent defending king, so the technique is to bring your own king up first and win without ever needing to capture.',
    distinctnessNote: 'Unlike every earlier level, White has no pawn of its own here — the passed pawn belongs to Black, and White\'s rook is already behind it (on the side it promoted FROM, not toward) rather than escorting one forward. The pawn looks free to grab with Rxe3, but Black\'s king stands right next to e3 and simply recaptures the rook — a genuine blunder, confirmed by the tablebase (Rxe3 is the only candidate move that throws the win away). So the king has to be brought in to finish the job instead, and the rook pivots to cut the defending king off once it strays rather than staying glued to the file.',
    startFen: '8/4R3/8/8/3k4/4p3/6K1/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kf3', 'Kc3', 'Rd7', 'Kb2', 'Rd3', 'Ka2', 'Ke2', 'Ka1', 'Rb3', 'Ka2', 'Rc3', 'Kb1', 'Kd1', 'Ka1', 'Kc1', 'e2', 'Ra3#'],
  },
  {
    id: 'level-9-final-test',
    name: 'Level 9 — Final Test',
    techniqueSummary: 'White to move and win.',
    distinctnessNote: 'Final test, no hints: the rook starts on the wrong file again, just like Level 3, but this time nothing points that out — the whole point is noticing it needs repositioning without being told. Combines that with Level 2\'s dodge (Rc1+) once the king closes in, on a new file, to check both pieces of the rule generalised rather than being memorised for one exact position.',
    startFen: '8/8/8/8/1P3k2/8/8/4K2R w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Ke2', 'Ke4', 'Rb1', 'Kd4', 'b5', 'Kc4', 'b6', 'Kc3', 'Rc1+', 'Kb3', 'b7', 'Ka3', 'b8=Q'],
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
    id: 'rook-behind-the-passed-pawn',
    trackId: 'rook-endgames',
    title: 'Rook Behind the Passed Pawn',
    description: 'Tarrasch\'s Rule: put your rook behind a passed pawn — your own, to shield it from checks on the way to promotion, or the opponent\'s, to attack it at maximum range.',
    lines,
  });

  course.lines.forEach((line, i) => { line.name = LEVEL_SPECS[i].name; });

  generateRookBehindCoachText(course);

  const outPath = 'content/courses/rook-behind-the-passed-pawn.json';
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
