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
 *   (a) the position really does require the king to leave a square and
 *       return to it two White moves later (the mechanical definition in
 *       lib/triangulationPedagogy.mjs, re-verified independently below via
 *       triangulationReturnPlies on the actual built line), and
 *   (b) at least one non-triangulating "obvious" alternative — a direct
 *       king move toward the action, or pushing the pawn immediately —
 *       is a real tablebase probe that only draws (spec.wrongTries),
 *       never asserted from memory of pawn-endgame theory.
 *
 * All 8 positions are pure K+P vs K (3 men), well within the LOCAL Syzygy
 * set's coverage (see lib/tablebase.mjs) — backend = 'local' throughout,
 * no network dependency. Levels 7 and 8 add one frozen, mutually-blocked
 * pawn pair each (h2/h3, then a2/a3) to disguise the otherwise-clean
 * geometry per the curriculum brief's "hidden triangulation" requirement;
 * each addition is re-verified against the tablebase to confirm the extra
 * men (5 total — still within local coverage) change nothing about the
 * win/draw verdicts already proven for the bare position.
 *
 * Lines are hand-written explicit SAN move lists via lib/outflankingLine.mjs's
 * buildExplicitLine (reused as-is, already reused by Rook Pawn Exception and
 * Breakthrough) — these are individually curated positions, not a mined
 * corpus, and every ply is still tablebase-checked exactly as
 * buildExplicitLine already does for the other courses. Six of the eight
 * start positions are the SAME verified king-and-pawn shape translated or
 * mirrored to a different file (the actual K+P vs K mechanics are
 * translation-invariant away from the a/h edges — confirmed empirically
 * below, not assumed) — the same "recognise the pattern on unfamiliar
 * squares, not a new mechanism" precedent Breakthrough's Level 6 used.
 */

import { readFileSync, writeFileSync } from 'node:fs';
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
    techniqueSummary: 'Walk the king out and back to the same square two moves later, so the pawn is unchanged but the opponent is now the one who has to move.',
    distinctnessNote: 'The course opener: a bare king-and-pawn triangle with nothing else on the board. Root position has exactly ONE winning first move (Kb6) — every other king move (d7, d6, d5, c5) and the immediate pawn push (b6) only draw, confirmed live against the tablebase in verifyWrongTriesFail. The third White move (Kb6 again) is independently re-detected as a genuine triangulation by lib/triangulationPedagogy.mjs\'s own mechanical definition, not asserted.',
    startFen: '1k6/8/2K5/1P6/8/8/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kb6', 'Ka8', 'Ka6', 'Kb8', 'Kb6', 'Kc8', 'Ka7', 'Kc7', 'b6+', 'Kc6', 'b7', 'Kc7', 'b8=Q'],
    wrongTries: ['Kd7', 'Kd6', 'Kd5', 'Kc5', 'b6'],
  },
  {
    id: 'level-2-why-the-direct-route-fails',
    name: 'Level 2 — Why the Direct Route Fails',
    techniqueSummary: 'The fastest-looking king walk toward the action draws; the move that actually wins looks slower because it heads toward the pawn\'s own file instead.',
    distinctnessNote: 'Same shape as Level 1, translated to the d-file (king e6/pawn d5/king d8) so the geometry reads differently at a glance. verifyWrongTriesFail confirms the four "direct" king moves toward Black\'s king (e5, f5, f6, f7) AND the immediate pawn push (d6) all only draw against the tablebase — only the seemingly-indirect Kd6 preserves the win, letting this level state exactly what the direct try would have been and why it fails, per the brief.',
    startFen: '3k4/8/4K3/3P4/8/8/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kd6', 'Kc8', 'Kc6', 'Kd8', 'Kd6', 'Ke8', 'Kc7', 'Ke7', 'd6+', 'Ke6', 'd7', 'Ke7', 'd8=Q'],
    wrongTries: ['Kf7', 'Kf6', 'Kf5', 'Ke5', 'd6'],
  },
  {
    id: 'level-3-create-zugzwang',
    name: 'Level 3 — Create Zugzwang',
    techniqueSummary: 'The triangle is not the point by itself — it exists to force the defending king to move from the one square it wants to stay on.',
    distinctnessNote: 'Same shape translated to the e-file (king d6/pawn e5/king e8), king approaching from the OTHER side (d, not f) so it is not a mirror of Level 2\'s exact path. verifyWrongTriesFail confirms c7, d5, c5, c6, and the immediate push e6 all only draw. The text names zugzwang explicitly at the triangulating move, matching the brief\'s requirement that this level connect the maneuver to that outcome in plain terms.',
    startFen: '4k3/8/3K4/4P3/8/8/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Ke6', 'Kf8', 'Kf6', 'Ke8', 'Ke6', 'Kd8', 'Kf7', 'Kd7', 'e6+', 'Kd6', 'e7', 'Kd7', 'e8=Q'],
    wrongTries: ['Kc7', 'Kd5', 'Kc5', 'Kc6', 'e6'],
  },
  {
    id: 'level-4-find-the-three-square-route',
    name: 'Level 4 — Find the Three-Square Route',
    techniqueSummary: 'Several king moves look like reasonable ways to improve the position, but only one of them actually starts the route that returns and wins.',
    distinctnessNote: 'Same shape translated to the g-file (king f6/pawn g5/king g8), right up against the h-file edge so the board reads unfamiliar. verifyWrongTriesFail confirms FOUR superficially similar king moves (e7, f5, e5, e6) all only draw against the tablebase, wider than the other levels\' typical draw set — deliberately, since this level is specifically about picking the correct square out of several plausible-looking ones, per the brief.',
    startFen: '6k1/8/5K2/6P1/8/8/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kg6', 'Kh8', 'Kh6', 'Kg8', 'Kg6', 'Kf8', 'Kh7', 'Kf7', 'g6+', 'Kf6', 'g7', 'Kf7', 'g8=Q'],
    wrongTries: ['Ke7', 'Kf5', 'Ke5', 'Ke6'],
  },
  {
    id: 'level-5-triangulation-before-the-pawn-push',
    name: 'Level 5 — Triangulation Before the Pawn Push',
    techniqueSummary: 'Pushing the pawn the moment it looks free throws the win away — the king has to finish its maneuver first.',
    distinctnessNote: 'Same shape translated to the c-file (king d6/pawn c5/king c8; this is the course\'s original canonical square set). verifyWrongTriesFail confirms pushing the pawn immediately (c6) only draws against the tablebase, live, the same pattern Breakthrough\'s Level 5 used for "don\'t push the passer too early" — Black\'s king simply meets the pawn head-on. Every direct king move (e7, e6, e5, d5) also only draws; only the king detour that completes the triangle first preserves the win.',
    startFen: '2k5/8/3K4/2P5/8/8/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kc6', 'Kb8', 'Kb6', 'Kc8', 'Kc6', 'Kd8', 'Kb7', 'Kd7', 'c6+', 'Kd6', 'c7', 'Kd7', 'c8=Q'],
    wrongTries: ['Ke7', 'Ke6', 'Ke5', 'Kd5', 'c6'],
  },
  {
    id: 'level-6-triangulation-vs-opposition',
    name: 'Level 6 — Triangulation vs Opposition',
    techniqueSummary: 'Facing the defending king down (plain opposition) is not enough by itself here — only actively trading the move away with a detour wins.',
    distinctnessNote: 'Same shape translated to the f-file (king e6/pawn f5/king f8). This is the course\'s deliberate contrast against Opposition and Key Squares, the same way Outflanking\'s Level 7 named its own distinction from this course: the first move puts the kings in textbook opposition (two apart, same file), but verifyWrongTriesFail confirms every non-triangulating try (d7, e5, d5, d6, and pushing f6) only draws — opposition alone never converts into the win without the active detour, which the text states in plain language.',
    startFen: '5k2/8/4K3/5P2/8/8/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kf6', 'Kg8', 'Kg6', 'Kf8', 'Kf6', 'Ke8', 'Kg7', 'Ke7', 'f6+', 'Ke6', 'f7', 'Ke7', 'f8=Q'],
    wrongTries: ['Kd7', 'Ke5', 'Kd5', 'Kd6', 'f6'],
  },
  {
    id: 'level-7-hidden-triangulation',
    name: 'Level 7 — Hidden Triangulation',
    techniqueSummary: 'The same tempo-losing idea still decides the result, even once the board looks like an ordinary, less symmetric ending.',
    distinctnessNote: 'Level 2\'s exact king-and-pawn shape (d-file), but with one extra, permanently frozen pawn pair on h2/h3 (mutually blocked head-on — neither can ever push, and neither has a legal capture, so the extra men can never enter play) so the position no longer reads as an obviously bare triangulation diagram. verifySpecs confirms the tablebase still calls this a win with the identical wrongTries (Kf7, Kf6, Kf5, Ke5, d6) drawing exactly as in the bare version — the frozen pawns genuinely change nothing, proving the hidden geometry does not alter the underlying mechanism. No coachText anywhere in this level telegraphs "triangulation" before the return happens.',
    startFen: '3k4/8/4K3/3P4/8/7p/7P/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kd6', 'Kc8', 'Kc6', 'Kd8', 'Kd6', 'Ke8', 'Kc7', 'Ke7', 'd6+', 'Ke6', 'd7', 'Ke7', 'd8=Q'],
    wrongTries: ['Kf7', 'Kf6', 'Kf5', 'Ke5', 'd6'],
  },
  {
    id: 'level-8-final-test-white-to-move-and-win',
    name: 'Level 8 — Final Test: White to Move and Win',
    techniqueSummary: 'White to move and win.',
    distinctnessNote: 'The capstone: Level 3\'s exact king-and-pawn shape (e-file), with the same kind of frozen decoy pawn pair as Level 7 (a2/a3 this time, so it is not a literal repeat of Level 7\'s own board) and absolutely no hint anywhere in the coachText — before the triangulating move itself — that triangulation, a return square, or a plan are even in play, per the brief. verifySpecs confirms the tablebase verdict and every wrongTry (c7, d5, c5, c6, and pushing e6) are unchanged from Level 3\'s bare version.',
    startFen: '4k3/8/3K4/4P3/8/p7/P7/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Ke6', 'Kf8', 'Kf6', 'Ke8', 'Ke6', 'Kd8', 'Kf7', 'Kd7', 'e6+', 'Kd6', 'e7', 'Kd7', 'e8=Q'],
    wrongTries: ['Kc7', 'Kd5', 'Kc5', 'Kc6', 'e6'],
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
    throw new Error(`${spec.id}: built line does not contain a genuine triangulation (king return to an exact earlier square, pawn unchanged) — this course only ships lines that need one`);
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
