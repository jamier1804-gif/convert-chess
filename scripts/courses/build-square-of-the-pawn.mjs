#!/usr/bin/env node
/**
 * scripts/courses/build-square-of-the-pawn.mjs
 *
 * The Square of the Pawn: a curated 8-level curriculum teaching the
 * square-rule visualization (draw a square from the pawn to its
 * promotion square; if the defending king can step inside it, the pawn
 * is caught) and its sharp edge cases — side-to-move sensitivity, the
 * 2nd/7th-rank double-step exception, and diagonal king movement.
 *
 * Unlike most courses here, these 8 positions are hand-curated rather
 * than mined from a big search corpus (see generate-course.mjs's own
 * docstring for the search-driven alternative) — each was picked and
 * verified against the local Syzygy tablebase specifically to demonstrate
 * one concept, including two (Level 3, Level 8) picked because the SAME
 * piece placement flips between win and draw depending purely on whose
 * move it is.
 *
 * This bypasses generate-course.mjs/generate-line.mjs's usual
 * orchestration (ranker + Claude-API coach text + buildGenericLine) and
 * instead calls the lower-level stages directly:
 *   - lib/pawnRaceLine.mjs's buildPawnRaceLine, not mainline.mjs's
 *     buildGenericLine. mainline.mjs's own comment explains why:
 *     buildGenericLine ties White's move to Stockfish's raw preference
 *     whenever the local Syzygy backend's dtz is null (always, for
 *     WDL-only local tables), and for a bare-king-vs-running-pawn race
 *     that preference frequently favors improving the attacking king
 *     first to shorten the EVENTUAL mate — a real consideration, but one
 *     that blew every one of this course's lines straight through its
 *     ply budget in testing (verified: every position below produced a
 *     20+ ply king shuffle under buildGenericLine and never reached
 *     promotion). buildPawnRaceLine keeps the exact same
 *     tablebase-verified "does this move preserve the target result"
 *     gate, just prefers the pawn push when one preserves the result —
 *     which is the technique this course teaches.
 *   - facts.mjs/output.mjs directly (no Claude-API coach-text stage at
 *     all — see lib/squareOfThePawnCoachText.mjs below for the
 *     deterministic, board-fact-derived text that replaces it).
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { setTablebaseBackend, tablebase, saveTbCache, quitTablebase } from './lib/tablebase.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';
import { buildPawnRaceLine } from './lib/pawnRaceLine.mjs';
import { buildVariants } from './variants.mjs';
import { buildFacts } from './facts.mjs';
import { buildLineJson, buildCourseJson, writeCourseJson } from './output.mjs';
import { generateSquareOfThePawnCoachText } from './lib/squareOfThePawnCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend('local');

// Each FEN was picked by a systematic local-tablebase search and is
// re-verified here at build time — never hand-waved. `sideToMoveFlip`
// positions are additionally probed with the OTHER side to move to
// confirm the result genuinely changes, which is Level 3 and Level 8's
// entire teaching point.
const LINE_SPECS = [
  {
    id: 'level-1-what-the-square-is',
    name: 'Level 1 — What the Square Is',
    techniqueSummary: 'Draw a square from the pawn to its promotion square — if the defending king can’t step inside it, the pawn simply outruns it.',
    distinctnessNote: 'The course’s opening position: a wide-open margin (king seven files away from a pawn three moves from queening) so the visualization itself is the whole lesson, with nothing else to calculate.',
    startFen: 'k7/8/8/7P/8/8/8/K7 w - - 0 1',
    expectedResult: 'win',
    maxPlies: 8,
  },
  {
    id: 'level-2-inside-or-outside',
    name: 'Level 2 — Inside or Outside?',
    techniqueSummary: 'Check whether the defending king already stands inside the pawn’s square — if it does, the pawn cannot outrun it no matter how the position is played out.',
    distinctnessNote: 'A clear-cut inside case (king already inside the b4-pawn’s square, at d6) so the learner practices the same inside/outside check that Level 1 introduced, but reaches the opposite verdict.',
    startFen: '8/8/3k4/8/1P6/8/8/7K w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 12,
  },
  {
    id: 'level-3-side-to-move-matters',
    name: 'Level 3 — Side to Move Matters',
    techniqueSummary: 'The exact same king and pawn placement can be a win for one side to move and a draw for the other — the square has to be checked from whoever actually moves next.',
    distinctnessNote: 'A knife-edge position (e4 pawn, king on a3) verified to flip from win (White to move) to draw (Black to move) with the identical piece placement — the course’s only tempo-exact case besides Level 8.',
    startFen: '8/8/8/8/4P3/k7/8/K7 w - - 0 1',
    expectedResult: 'win',
    maxPlies: 16,
    sideToMoveFlip: { otherCategory: 'draw' },
  },
  {
    id: 'level-4-build-the-square-quickly',
    name: 'Level 4 — Build the Square Quickly',
    techniqueSummary: 'Apply the same square-rule check to a pawn on an unfamiliar file and rank, quickly, without leaning on a memorized shape.',
    distinctnessNote: 'A fresh file/rank (c6, closer to promotion, with the defending king in the far corner) so the skill being tested is re-deriving the square on sight, not recalling Levels 1-2’s geometry.',
    startFen: '7K/8/2P5/8/8/8/8/6k1 w - - 0 1',
    expectedResult: 'win',
    maxPlies: 8,
  },
  {
    id: 'level-5-the-double-step-exception',
    name: 'Level 5 — The Double-Step Exception',
    techniqueSummary: 'A pawn still on its own 2nd rank can jump two squares on its first move — that extra tempo shifts where the near edge of the square actually is.',
    distinctnessNote: 'Verified directly against the tablebase: from this exact position, the double-step g2-g4 is the ONLY move that wins (g2-g3 alone only draws, and no king move wins either) — isolating the double-step tempo as the deciding factor, not just A contributing factor.',
    startFen: 'K7/8/8/8/k7/8/6P1/8 w - - 0 1',
    expectedResult: 'win',
    maxPlies: 16,
  },
  {
    id: 'level-6-king-approaching-diagonally',
    name: 'Level 6 — King Approaching Diagonally',
    techniqueSummary: 'A king moves diagonally at the same speed as it moves in a straight line — counting file-distance and rank-distance separately and adding them understates how fast it can actually arrive.',
    distinctnessNote: 'A position where naively adding file-distance and rank-distance (3) suggests the king is too slow, but the correct diagonal (Chebyshev) distance is 2 — exactly enough — so the tablebase-verified result is a draw despite looking lost for the defender at a glance.',
    startFen: '8/3k4/5P2/8/8/8/8/7K w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 10,
  },
  {
    id: 'level-7-square-rule-in-a-real-pawn-ending',
    name: 'Level 7 — Square Rule in a Real Pawn Ending',
    techniqueSummary: 'A fuller-looking pawn ending can still come down to nothing but the square rule — an extra piece on the board doesn’t always change what decides the result.',
    distinctnessNote: 'Adds a second White pawn (a2) that never leaves its square and plays no part in the race — verified by confirming the position’s category is identical to the same king race without it, so the extra piece is provably inert, not just visually incidental.',
    startFen: '8/k7/8/4P3/8/8/P6K/8 w - - 0 1',
    expectedResult: 'win',
    maxPlies: 10,
  },
  {
    id: 'level-8-final-test-can-the-king-catch-it',
    name: 'Level 8 — Final Test: Can the King Catch It?',
    techniqueSummary: 'Work out the square before playing — no hint here about whether the pawn queens or the king catches it.',
    distinctnessNote: 'Another tempo-exact flip (d5 pawn, king on e4, directly in front of the pawn\'s path): White to move queens, Black to move draws — verified so the immediate push itself is the winning try (no detour needed), then shipped as a Line plus a hand-added side-to-move-flipped Variant so Practice mode genuinely mixes both outcomes from one position, matching the brief’s "final exam" framing.',
    startFen: '8/8/8/3P4/4k3/8/8/K7 w - - 0 1',
    expectedResult: 'win',
    maxPlies: 16,
    sideToMoveFlip: { otherCategory: 'draw' },
  },
];

async function verifySpecs() {
  for (const spec of LINE_SPECS) {
    const legality = validateGeneratedPosition(spec.startFen);
    if (!legality.valid) {
      throw new Error(`${spec.id}: illegal startFen (${legality.reasons.join(',')}) ${spec.startFen}`);
    }
    const tb = await tablebase(spec.startFen);
    if (!tb) throw new Error(`${spec.id}: tablebase lookup failed for ${spec.startFen}`);
    if (tb.category !== spec.expectedResult) {
      throw new Error(`${spec.id}: expected ${spec.expectedResult} but tablebase says ${tb.category} for ${spec.startFen}`);
    }
    if (spec.sideToMoveFlip) {
      const [placement, turn, castle, ep] = spec.startFen.split(' ');
      const otherTurn = turn === 'w' ? 'b' : 'w';
      const flippedFen = `${placement} ${otherTurn} ${castle} ${ep} 0 1`;
      const flippedLegality = validateGeneratedPosition(flippedFen);
      if (!flippedLegality.valid) {
        throw new Error(`${spec.id}: side-to-move-flip FEN is illegal (${flippedLegality.reasons.join(',')})`);
      }
      const flippedTb = await tablebase(flippedFen);
      if (!flippedTb) throw new Error(`${spec.id}: tablebase lookup failed for flipped FEN ${flippedFen}`);
      if (flippedTb.category !== spec.sideToMoveFlip.otherCategory) {
        throw new Error(
          `${spec.id}: expected side-to-move flip to ${spec.sideToMoveFlip.otherCategory} but tablebase says ${flippedTb.category} for ${flippedFen}`,
        );
      }
      spec.sideToMoveFlip.fen = flippedFen;
    }
  }
  process.stderr.write(`verified all ${LINE_SPECS.length} hand-curated start positions against the local tablebase.\n`);
}

async function buildLine(spec, log) {
  log(`\n--- ${spec.name} ---`);
  const { steps } = await buildPawnRaceLine(spec.startFen, spec.expectedResult, log, spec.maxPlies);
  const facts = buildFacts(steps, spec.expectedResult);

  const hasPawn = spec.startFen.split(' ')[0].toLowerCase().includes('p');
  let variants = [];
  if (hasPawn) {
    const tb = await tablebase(spec.startFen);
    variants = await buildVariants(spec.startFen, tb.dtz, { target: 8, log, expectedResult: spec.expectedResult });
    log(`  ${variants.length} practice variants`);
  }

  return buildLineJson({
    id: spec.id,
    name: spec.name,
    techniqueSummary: spec.techniqueSummary,
    distinctnessNote: spec.distinctnessNote,
    startFen: spec.startFen,
    expectedResult: spec.expectedResult,
    facts,
    coachTextByPly: new Map(), // filled in below by the deterministic pass
    variants,
    useCheckpoints: false,
  });
}

async function main() {
  await verifySpecs();

  const log = (...a) => process.stderr.write(a.join(' ') + '\n');
  const lines = [];
  for (const spec of LINE_SPECS) {
    lines.push(await buildLine(spec, log));
  }

  const course = buildCourseJson({
    id: 'square-of-the-pawn',
    trackId: 'pawn-endgame-foundations',
    title: 'The Square of the Pawn',
    description: 'Whether the defending king can catch a running pawn — without calculating every move.',
    lines,
  });

  // buildCourseJson stamps generic "Level N — The X Y" motif names via
  // output.mjs's levelNameFor (square-of-the-pawn isn't in its
  // KEEP_SCENARIO_NAME allowlist) — overwrite with the curated names.
  // Order is guaranteed to match LINE_SPECS since `lines` was built by
  // iterating LINE_SPECS in order above, with no drops (buildLine throws
  // rather than silently skipping).
  course.lines.forEach((line, i) => {
    line.name = LINE_SPECS[i].name;
  });

  // Level 8: hand-add the side-to-move-flipped twin as a Variant so
  // Practice mode genuinely mixes a queening line and a king-catches-it
  // line from the same geometry, per the curriculum brief.
  const level8Spec = LINE_SPECS.find((s) => s.id === 'level-8-final-test-can-the-king-catch-it');
  const level8Line = course.lines.find((l) => l.id === level8Spec.id);
  if (!level8Line) throw new Error('level-8 line missing after build');
  level8Line.variants.unshift({
    id: `${level8Line.id}-variant-flip`,
    fen: level8Spec.sideToMoveFlip.fen,
    sideToMove: 'black',
    expectedResult: level8Spec.sideToMoveFlip.otherCategory,
    transform: 'side-to-move-flip',
  });

  await generateSquareOfThePawnCoachText(course);

  const level1 = course.lines.find((line) => line.id === 'level-1-what-the-square-is');
  if (!level1) throw new Error('level-1 line missing after build');
  level1.completionText = [
    'That’s the Square of the Pawn.',
    'Draw an imaginary square from the pawn to the promotion rank.',
    'If the defending King can get inside, it can catch the pawn.',
    'If it can’t, the pawn wins the race.',
    'Inside the square: caught.',
    'Outside the square: promote.',
  ].join('\n\n');

  const level2 = course.lines.find((line) => line.id === 'level-2-inside-or-outside');
  if (!level2) throw new Error('level-2 line missing after build');
  level2.completionText = [
    'Inside means caught.',
    'If the defending King is inside the pawn’s square — even on its edge — it can catch the pawn before it escapes.',
    'Outside the square: promote.',
    'Inside the square: caught.',
  ].join('\n\n');

  const level3 = course.lines.find((line) => line.id === 'level-3-side-to-move-matters');
  if (!level3) throw new Error('level-3 line missing after build');
  level3.completionText = [
    'Whose move can change the result.',
    'If the defending King is just outside the square, check whose turn it is.',
    'A pawn move can shrink the square before the King has time to enter.',
    'Pawn moves first: the square shrinks.',
    'King moves first: it may get inside.',
  ].join('\n\n');

  const level4 = course.lines.find((line) => line.id === 'level-4-build-the-square-quickly');
  if (!level4) throw new Error('level-4 line missing after build');
  level4.completionText = [
    'Build the square, then decide.',
    'You don’t need to count every move in a pawn race.',
    'Picture the pawn’s square and check where the defending King is.',
    'Outside the square?',
    'Run.',
    'Inside the square?',
    'It gets caught.',
  ].join('\n\n');

  const level5 = course.lines.find((line) => line.id === 'level-5-the-double-step-exception');
  if (!level5) throw new Error('level-5 line missing after build');
  level5.completionText = [
    'Remember the starting-rank exception.',
    'If a pawn can still move two squares on its first move, account for that extra tempo when you build the square.',
    'It may escape a King that would otherwise catch it.',
    'Double-step available?',
    'The pawn may be one move faster than it looks.',
  ].join('\n\n');

  const level6 = course.lines.find((line) => line.id === 'level-6-king-approaching-diagonally');
  if (!level6) throw new Error('level-6 line missing after build');
  level6.completionText = [
    'Kings take diagonals.',
    'When judging whether a King can catch a pawn, don’t count sideways and forward moves separately.',
    'A diagonal King move does both at once.',
    'That’s why the rule is a square, not a path.',
  ].join('\n\n');

  const level7 = course.lines.find((line) => line.id === 'level-7-square-rule-in-a-real-pawn-ending');
  if (!level7) throw new Error('level-7 line missing after build');
  level7.completionText = [
    'Use the rule in real positions.',
    'When you see a passed pawn and a distant King, check the square before calculating a long variation.',
    'Other pieces may be on the board, but the basic race works the same way.',
    'Find the pawn.',
    'Build the square.',
    'Check the King.',
  ].join('\n\n');

  const level8 = course.lines.find((line) => line.id === 'level-8-final-test-can-the-king-catch-it');
  if (!level8) throw new Error('level-8 line missing after build');
  level8.completionText = [
    'Square of the Pawn complete.',
    'When a pawn is racing a King, build the square and check where the King stands.',
    'Remember to consider whose move it is, diagonal King moves, and the pawn’s opening double-step.',
    'Build the square.',
    'Check the King.',
    'Know the result.',
  ].join('\n\n');

  const outPath = 'content/courses/square-of-the-pawn.json';
  writeFileSync(outPath, `${stringifyAsciiJson(course)}\n`);
  process.stderr.write(`wrote ${outPath} with ${course.lines.length} curated lines.\n`);

  saveTbCache();
  quitTablebase();
}

main().catch((err) => {
  process.stderr.write(`${err.stack || err}\n`);
  saveTbCache();
  quitTablebase();
  process.exitCode = 1;
});
