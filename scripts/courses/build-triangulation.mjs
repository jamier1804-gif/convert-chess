#!/usr/bin/env node
/**
 * scripts/courses/build-triangulation.mjs
 *
 * Triangulation: a curated 8-level curriculum (replacing a 10-level corpus
 * mined wholesale from a search, which shipped as 10 near-identical
 * "Level N — The X Tempo Switch" levels with no real curriculum — see
 * propose-triangulation.mjs / rewrite-triangulation.mjs for the old
 * generator-driven approach this replaces entirely, same as Square of the
 * Pawn, Outflanking, Rook Pawn Exception and Breakthrough before it).
 *
 * Hard scope boundary this course exists to respect (from the task brief):
 * "If triangulation were removed from the solution, the position should no
 * longer work the same way. Otherwise it probably belongs in Opposition and
 * Key Squares instead." Concretely, verifySpecs()/verifyWrongTriesFail()
 * below prove, for every single level, that:
 *   (a) the position really does require a three-square king circuit that
 *       repeats the piece placement with Black to move (the definition in
 *       lib/triangulationPedagogy.mjs, re-verified independently below via
 *       triangulationReturnPlies on the actual built line), and
 *   (b) at least one non-triangulating "obvious" alternative — a direct
 *       king move toward the action, or pushing the pawn immediately —
 *       is a real tablebase probe that only draws (spec.wrongTries),
 *       never asserted from memory of pawn-endgame theory.
 *
 * All 8 positions contain five pieces, within the local Syzygy set's
 * coverage (see lib/tablebase.mjs). They use different pawn structures and
 * king geometries so later levels test recognition rather than translations
 * of a single diagram.
 *
 * Lines are hand-written explicit SAN move lists via lib/outflankingLine.mjs's
 * buildExplicitLine (reused as-is, already reused by Rook Pawn Exception and
 * Breakthrough) — these are individually curated positions, not a mined
 * corpus, and every ply is still tablebase-checked exactly as
 * buildExplicitLine already does for the other courses.
 */

import { writeFileSync } from 'node:fs';
import { setTablebaseBackend, tablebase, saveTbCache, quitTablebase } from './lib/tablebase.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';
import { buildExplicitLine } from './lib/outflankingLine.mjs';
import { buildVariants } from './variants.mjs';
import { buildFacts } from './facts.mjs';
import { buildLineJson, buildCourseJson } from './output.mjs';
import { applyTriangulationPedagogy, triangulationReturnPlies } from './lib/triangulationPedagogy.mjs';
import { generateTriangulationCoachText } from './lib/triangulationCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend('local');

const LEVEL_SPECS = [
  {
    id: 'level-1-what-triangulation-is',
    name: 'Level 1 — What Triangulation Is',
    techniqueSummary: 'Use three king moves to repeat the position with the opponent to move.',
    distinctnessNote: 'A genuine three-square circuit: d5-e5-e4-d5, while Black returns e7-f8-e7. The placement repeats after five plies with Black to move. Immediate c7 and a5 both draw.',
    startFen: '8/p3k3/2P5/3K4/P7/8/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Ke5', 'Kf8', 'Ke4', 'Ke7', 'Kd5', 'Kf6', 'c7', 'a6', 'a5', 'Kf5', 'c8=Q+'],
    wrongTries: ['c7', 'a5'],
  },
  {
    id: 'level-2-why-the-direct-route-fails',
    name: 'Level 2 — Why the Direct Route Fails',
    techniqueSummary: 'Delay the pawn push until the king circuit has handed the move to the defender.',
    distinctnessNote: 'White circles f2-f3-g3-f2 while Black returns d3-c2-d3. Pushing either pawn immediately draws; Kf3 is the only winning first move.',
    startFen: '8/1p6/8/P7/8/3kP3/5K2/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kf3', 'Kc2', 'Kg3', 'Kd3', 'Kf2', 'Kc4', 'e4', 'Kb5', 'e5', 'Kxa5', 'e6', 'Kb6', 'e7', 'Kc7', 'e8=Q'],
    wrongTries: ['a6', 'e4'],
  },
  {
    id: 'level-3-create-zugzwang',
    name: 'Level 3 — Create Zugzwang',
    techniqueSummary: 'Repeat the placement with Black to move, turning a stable defence into zugzwang.',
    distinctnessNote: 'White circles h7-g8-h8-h7 while Black returns f6-f5-f6. The circuit forces Black to yield after d3 would only draw.',
    startFen: '8/7K/5k1P/8/3p4/8/3P4/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kg8', 'Kf5', 'Kh8', 'Kf6', 'Kh7', 'Kf7', 'd3', 'Ke6', 'Kg6', 'Kd5', 'h7', 'Ke6', 'h8=Q'],
    wrongTries: ['d3'],
  },
  {
    id: 'level-4-find-the-three-square-route',
    name: 'Level 4 — Find the Three-Square Route',
    techniqueSummary: 'Recognise the three distinct king squares that preserve the position and lose a tempo.',
    distinctnessNote: 'White circles g3-f3-g2-g3 while Black returns f5-g6-f5. The d-pawn must wait until the circuit is complete.',
    startFen: '8/3p4/8/5k2/3P1P2/6K1/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kf3', 'Kg6', 'Kg2', 'Kf5', 'Kg3', 'Ke4', 'Kg4', 'd6', 'd5', 'Kd3', 'f5', 'Kc2', 'f6', 'Kb1', 'f7', 'Kc2', 'f8=Q'],
    wrongTries: ['d5'],
  },
  {
    id: 'level-5-triangulation-before-the-pawn-push',
    name: 'Level 5 — Triangulate Before the Pawn Push',
    techniqueSummary: 'Keep the pawn fixed while the kings change whose turn it is, then begin the breakthrough.',
    distinctnessNote: 'White circles f7-f6-g6-f7 while Black returns d7-e8-d7. Pushing c4 immediately draws; the king circuit preserves the win.',
    startFen: '8/3k1K2/8/8/8/1pP5/1P6/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kf6', 'Ke8', 'Kg6', 'Kd7', 'Kf7', 'Kc7', 'Ke6', 'Kb6', 'Kd5', 'Ka5', 'c4', 'Kb6', 'c5+', 'Ka5', 'c6', 'Ka6', 'c7', 'Kb7', 'c8=Q+'],
    wrongTries: ['c4'],
  },
  {
    id: 'level-6-triangulation-vs-opposition',
    name: 'Level 6 — Triangulation and Opposition',
    techniqueSummary: 'Use triangulation to reach the same king placement with the opposition transferred to the defender.',
    distinctnessNote: 'White circles g5-g4-h5-g5 while Black returns e5-d6-e5. The circuit changes who must give way; d4+ immediately draws.',
    startFen: '8/7p/7P/4k1K1/8/3P4/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kg4', 'Kd6', 'Kh5', 'Ke5', 'Kg5', 'Ke6', 'd4', 'Kd5', 'Kf6', 'Kc4', 'Kg7', 'Kb3', 'd5', 'Ka2', 'd6', 'Ka1', 'd7', 'Kb1', 'd8=Q'],
    wrongTries: ['d4+'],
  },
  {
    id: 'level-7-hidden-triangulation',
    name: 'Level 7 — Hidden Triangulation',
    techniqueSummary: 'Find the tempo circuit inside a busier pawn ending before calculating the pawn race.',
    distinctnessNote: 'White circles f6-f7-g7-f6 while Black returns c7-c8-c7. Both immediate pawn pushes draw, making the quiet king circuit essential.',
    startFen: '8/2kp4/5K2/8/8/2P1P3/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kf7', 'Kc8', 'Kg7', 'Kc7', 'Kf6', 'Kd8', 'c4', 'd6', 'e4', 'd5', 'exd5', 'Kd7', 'c5', 'Ke8', 'c6', 'Kd8', 'd6', 'Ke8', 'c7', 'Kd7', 'c8=Q+'],
    wrongTries: ['e4', 'c4'],
  },
  {
    id: 'level-8-final-test-white-to-move-and-win',
    name: 'Level 8 — Final Test: White to Move and Win',
    techniqueSummary: 'Identify the circuit, transfer the move, and convert the resulting pawn ending.',
    distinctnessNote: 'White circles f2-e2-f1-e1 while Black returns c1-b1-c1. The final level hides the circuit in a distant king-and-pawn race; f4 immediately draws.',
    startFen: '8/8/8/5p2/8/8/5P2/2k1K3 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Ke2', 'Kb1', 'Kf1', 'Kc1', 'Ke1', 'Kc2', 'Ke2', 'f4', 'Kf3', 'Kc3', 'Kxf4', 'Kb2', 'f3', 'Ka1', 'Kf5', 'Kb1', 'f4', 'Ka1', 'Ke4', 'Kb1', 'f5', 'Ka1', 'f6', 'Kb1', 'f7', 'Kc1', 'f8=Q'],
    wrongTries: ['f4'],
  },
];

async function verifySpecs() {
  for (const spec of LEVEL_SPECS) {
    const legality = validateGeneratedPosition(spec.startFen);
    if (!legality.valid) {
      throw new Error(`${spec.id}: illegal startFen (${legality.reasons.join(',')}) ${spec.startFen}`);
    }
    const tb = await tablebase(spec.startFen);
    if (!tb) throw new Error(`${spec.id}: tablebase lookup failed for ${spec.startFen}`);
    if (tb.category !== spec.expectedResult) {
      throw new Error(`${spec.id}: expected ${spec.expectedResult} but tablebase says ${tb.category} for ${spec.startFen}`);
    }
  }
  process.stderr.write(`verified all ${LEVEL_SPECS.length} hand-curated start positions against the local tablebase.\n`);
}

/** The course's hard scope boundary, live against the tablebase: for every
 * level, at least one non-triangulating "obvious" alternative — a direct
 * king move, or pushing the pawn immediately — must NOT preserve the win.
 * If it did, the position wouldn't actually need triangulation and would
 * belong in Opposition and Key Squares instead, per the brief. */
async function verifyWrongTriesFail(spec) {
  const tb = await tablebase(spec.startFen);
  for (const san of spec.wrongTries) {
    const move = tb.moves.find((m) => m.san === san);
    if (!move) throw new Error(`${spec.id}: expected "${san}" to be a legal move at ${spec.startFen}`);
    const preservesWin = move.category === 'loss' || move.checkmate;
    if (preservesWin) {
      throw new Error(`${spec.id}: expected "${san}" to throw away the win, but the tablebase says it still wins (category=${move.category})`);
    }
  }
  process.stderr.write(`${spec.id}: confirmed ${spec.wrongTries.length} non-triangulating alternative(s) only draw — triangulation is load-bearing here.\n`);
}

async function buildLine(spec, log) {
  log(`\n--- ${spec.name} ---`);
  const { steps } = await buildExplicitLine(spec.startFen, spec.expectedResult, spec.sanMoves);

  // Independently re-verify the genuine-triangulation claim against the
  // actual built line, the same mechanical definition the shipped
  // checkpoint/visuals machinery relies on — not just trusted from the
  // hand-picked SAN list.
  const returnPlies = triangulationReturnPlies({ mainLine: steps.map((s) => ({ ...s, mover: s.mover, moveUci: s.uci })) });
  if (returnPlies.size === 0) {
    throw new Error(`${spec.id}: built line does not contain a genuine three-square triangulation that repeats the placement with Black to move`);
  }
  log(`  genuine triangulation confirmed at ply ${[...returnPlies].join(', ')}`);

  const facts = buildFacts(steps, spec.expectedResult);

  const tb = await tablebase(spec.startFen);
  let variants = [];
  try {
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
    coachTextByPly: new Map(), // filled in below by the deterministic pass
    variants,
    useCheckpoints: false,
  });
}

async function main() {
  await verifySpecs();
  for (const spec of LEVEL_SPECS) {
    await verifyWrongTriesFail(spec);
  }

  const log = (...a) => process.stderr.write(a.join(' ') + '\n');
  const lines = [];
  for (const spec of LEVEL_SPECS) {
    lines.push(await buildLine(spec, log));
  }

  const course = buildCourseJson({
    id: 'triangulation',
    trackId: 'pawn-endgame-foundations',
    title: 'Triangulation',
    description: 'When the direct approach draws, losing a tempo on purpose is what wins.',
    lines,
  });

  // buildCourseJson stamps generic "Level N — The X Y" motif names via
  // output.mjs's levelNameFor (triangulation isn't in its
  // KEEP_SCENARIO_NAME allowlist) — overwrite with the curated names, same
  // order as LEVEL_SPECS (buildLine throws rather than silently dropping,
  // so the arrays stay aligned).
  course.lines.forEach((line, i) => { line.name = LEVEL_SPECS[i].name; });

  // Layer the checkpoint/phase machinery on top of the built lines (this
  // mechanically detects, per-ply from the actual FENs, which White king
  // move genuinely completes a triangulation) before coachText, since the
  // triangulate-ply coachText below is required to name the return square.
  applyTriangulationPedagogy(course);
  generateTriangulationCoachText(course);

  const completionTexts = [
    ['That’s triangulation.', 'The King used three squares to repeat the position with Black to move.', 'Keep the position, change the turn.'],
    ['The direct push had to wait.', 'Triangulation forced the defending King away before the passer advanced.', 'Change the move order, then push.'],
    ['Triangulation created zugzwang.', 'Black received the same position but could no longer pass the move back.', 'Same squares, wrong turn for the defender.'],
    ['You found the three-square route.', 'A real triangle uses three distinct King squares and returns to the starting point.', 'Leave, turn, return.'],
    ['Prepare before you break.', 'The King circuit improved the move order before White changed the pawn structure.', 'Triangulate first, push second.'],
    ['Triangulation transferred the opposition.', 'Repeating the placement with Black to move forced the defending King to give way.', 'When the setup is right, change whose turn it is.'],
    ['The pattern still works in a busier ending.', 'Find the King circuit before calculating every pawn exchange.', 'Fix the move order, then create the passers.'],
    ['Triangulation complete.', 'Use a three-square King circuit when the position would work if only the opponent had the move.', 'Keep the position, hand over the turn, then convert.'],
  ];
  course.lines.forEach((line, index) => {
    line.completionText = completionTexts[index].join('\n\n');
  });

  const outPath = 'static/courses/triangulation.json';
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
