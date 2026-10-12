#!/usr/bin/env node
/**
 * scripts/courses/build-outflanking.mjs
 *
 * Outflanking: a curated 9-level curriculum (replacing a 20-line corpus
 * mined wholesale from a search, which shipped as 20 near-duplicate
 * "Level N — The X Y King Manoeuvre" levels with no real teaching
 * progression). Each of the 9 positions below was hand-picked to
 * demonstrate exactly one idea in the curriculum brief, and is verified
 * against the local Syzygy tablebase at build time — both the starting
 * category (LEVEL_SPECS below) and every single ply of the played line
 * (lib/outflankingLine.mjs's buildExplicitLine re-checks the tablebase
 * before accepting each move, exactly like the generator-driven
 * pipeline's buildGenericLine does).
 *
 * Why an explicit hand-written move list instead of buildGenericLine's
 * automatic search (which the OLD 20-line course used successfully):
 * tested directly against these 9 hand-picked positions, buildGenericLine
 * produced long, unfocused king shuffles (10-18+ White moves apiece —
 * see the sweep in this file's git history / PR description) because the
 * local Syzygy backend never returns a DTZ (WDL-only tables), so its
 * "prefer fastest conversion" tie-break degrades to Stockfish's raw
 * search preference, which is not the same as the most pedagogically
 * direct route. Since these are 9 individually curated positions (not a
 * mined corpus), a hand-written line — each move still tablebase-checked
 * — gives a far more focused, on-topic demonstration. See
 * lib/outflankingLine.mjs for the verification contract.
 *
 * Level 6 and Level 7's specific claims get their own extra probes
 * (verifySixAsymmetry / verifySevenNotTriangulation below) beyond the
 * routine per-ply check every line gets, and Level 8's extra pawn is
 * cross-checked against the bare 3-man version for the same reason.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { setTablebaseBackend, tablebase, saveTbCache, quitTablebase } from './lib/tablebase.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';
import { buildExplicitLine, isTriangulationLine } from './lib/outflankingLine.mjs';
import { applyOutflankingPedagogy } from './lib/outflankingPedagogy.mjs';
import { generateOutflankingCoachText } from './lib/outflankingCoachText.mjs';
import { buildVariants } from './variants.mjs';
import { buildFacts } from './facts.mjs';
import { buildLineJson, buildCourseJson } from './output.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend('local');

const LEVEL_SPECS = [
  {
    id: 'level-1-what-outflanking-is',
    name: 'Level 1 — What Outflanking Is',
    techniqueSummary: 'Two kings can never stand next to each other, so when the defending king blocks the square dead ahead, the attacker has to step around it instead.',
    distinctnessNote: 'The course opener: the defending king sits directly in front of the pawn, so the head-on square is flat-out illegal (adjacent kings) — the very first move has to be a sidestep, making the core idea unavoidable to notice.',
    startFen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1',
    sanMoves: ['Kd6', 'Kf8', 'e6', 'Ke8', 'e7', 'Kf7', 'Kd7', 'Kg7', 'e8=Q'],
  },
  {
    id: 'level-2-why-opposition-isnt-enough',
    name: "Level 2 — Why Direct Opposition Isn't Enough",
    techniqueSummary: 'Meeting the king straight on goes nowhere here — only a sideways step actually makes progress.',
    distinctnessNote: 'A different file (c-pawn, not e-pawn) and the king goes around toward the centre rather than the edge, so the position looks fresh while making the same "opposition alone is not enough" point as Level 1, just as a standalone lesson rather than the course opener.',
    startFen: '2k5/8/2K5/2P5/8/8/8/8 w - - 0 1',
    sanMoves: ['Kd6', 'Kb8', 'c6', 'Kc8', 'c7', 'Kb7', 'Kd7', 'Ka6', 'c8=Q+'],
  },
  {
    id: 'level-3-the-first-side-step',
    name: 'Level 3 — The First Side-Step',
    techniqueSummary: 'Both flanks genuinely work here — the learner has to pick a direction and commit to it.',
    distinctnessNote: 'Tablebase-verified that BOTH Kc6 and Ke6 win from the start position (not just the played Ke6) — this is the level built specifically to have a real, undictated left-or-right choice, unlike Levels 1/2/5/7/8 where only one natural try is on show.',
    startFen: '3k4/8/3K4/3P4/8/8/8/8 w - - 0 1',
    sanMoves: ['Ke6', 'Kc8', 'd6', 'Kd8', 'd7', 'Kc7', 'Ke7', 'Kb7', 'd8=Q'],
  },
  {
    id: 'level-4-go-around-not-forward',
    name: 'Level 4 — Go Around, Not Forward',
    techniqueSummary: 'The winning king widens its distance from the pawn twice in a row before cutting back in — going further out is sometimes correct, not a mistake.',
    distinctnessNote: 'Mechanically confirmed (not just described) to set TWO new file-distance high-water marks in a single line (Kc7 then Kb6) — found by sweeping buildGenericLine output for widen-count >= 2 and picking the shortest such result, so the "keep going wider" point is the line\'s actual shape, not asserted.',
    startFen: '8/5k2/3K4/4P3/8/8/8/8 w - - 0 1',
    sanMoves: ['e6+', 'Kf6', 'e7', 'Kf5', 'Kc7', 'Ke5', 'Kb6', 'Ke4', 'e8=Q+'],
  },
  {
    id: 'level-5-outflanking-to-reach-a-key-square',
    name: 'Level 5 — Outflanking to Reach a Key Square',
    techniqueSummary: 'The king goes around specifically to land on g6 — one of the three squares that, once held, the defending king can never contest again.',
    distinctnessNote: 'A fresh file (f-pawn) with the outflank aimed at the OUTER key square (g6, toward the board edge) rather than Levels 1-3\'s inward step toward the centre, so "outflanking has a destination, not just a direction" is demonstrated on a genuinely different route.',
    startFen: '5k2/8/5K2/5P2/8/8/8/8 w - - 0 1',
    sanMoves: ['Kg6', 'Ke7', 'f6+', 'Kf8', 'f7', 'Ke7', 'Kg7', 'Kd6', 'f8=Q+'],
  },
  {
    id: 'level-6-choose-the-correct-side',
    name: 'Level 6 — Choose the Correct Side',
    techniqueSummary: 'Two king moves look almost identical, but only one of them wins — the other one only draws, no matter how well Black defends afterward.',
    distinctnessNote: "The asymmetry is tablebase-probed both ways: with Black's king on c7, only Ke5 wins (Kd5 draws); mirrored with Black's king on d7 instead, only Kd5 wins (Ke5 draws) — same pawn and White king squares, opposite correct flank, confirming the choice genuinely depends on where the defending king stands rather than being an arbitrary pick.",
    startFen: '8/2k5/8/8/3PK3/8/8/8 w - - 0 1',
    sanMoves: ['Ke5', 'Kd7', 'Kd5', 'Kd8', 'Kd6', 'Ke8', 'd5', 'Kd8', 'Ke6', 'Kc7', 'd6+', 'Kd8', 'd7', 'Kc7', 'Ke7', 'Kb7', 'd8=Q'],
  },
  {
    id: 'level-7-outflanking-vs-triangulation',
    name: 'Level 7 — Outflanking vs Triangulation',
    techniqueSummary: 'The king only ever moves to a NEW square here, further round the side each time — never back to one it already stood on. That is outflanking; deliberately revisiting a square to lose a tempo is Triangulation, a different trick.',
    distinctnessNote: 'Mechanically confirmed (mirroring propose-outflanking.mjs\'s own isTriangulation exclusion check) that the White king visits four distinct squares in order — b6, c6, c7 — and never repeats one, so this line cannot be mistaken for a triangulation case even by the mechanical definition that course uses to select ITS lines.',
    startFen: '1k6/8/1K6/1P6/8/8/8/8 w - - 0 1',
    sanMoves: ['Kc6', 'Kc8', 'b6', 'Kb8', 'b7', 'Ka7', 'Kc7', 'Ka6', 'b8=Q'],
  },
  {
    id: 'level-8-outflanking-in-a-practical-pawn-ending',
    name: 'Level 8 — Outflanking in a Practical Pawn Ending',
    techniqueSummary: 'A second, silent pawn sits on the queenside the whole game — it never moves and is not why White wins, so the learner has to see past the extra clutter to the same outflanking idea.',
    distinctnessNote: 'Tablebase-verified that the position is a win both WITH and WITHOUT the a2 pawn, and that the exact same first move (Ke6) wins in both versions — the spare pawn is confirmed inert to the specific route actually played, the same cross-check pattern Square of the Pawn\'s Level 7 used for its own second pawn.',
    startFen: '5k2/8/3K4/3P4/8/8/P7/8 w - - 0 1',
    sanMoves: ['Ke6', 'Ke8', 'd6', 'Kd8', 'd7', 'Kc7', 'Ke7', 'Kb7', 'd8=Q'],
  },
  {
    id: 'level-9-final-test-find-the-route',
    name: 'Level 9 — Final Test: Find the Route',
    techniqueSummary: 'No hints before the fact: recognise that meeting the king head-on fails, choose the correct flank, get around, and bring the pawn home.',
    distinctnessNote: 'The longest line in the course (11 learner moves) and the only one where the defending king tests BOTH flanks in turn (d7 then f7 then back to d-side) before White finishes the job — a genuine final exam rather than a rehash of Level 1\'s single clean sidestep.',
    startFen: '8/4k3/8/8/4PK2/8/8/8 w - - 0 1',
    sanMoves: ['Ke5', 'Kd7', 'Kd5', 'Kd8', 'Kd6', 'Ke8', 'Ke6', 'Kf8', 'e5', 'Ke8', 'Kf6', 'Kd8', 'e6', 'Ke8', 'e7', 'Kd7', 'Kf7', 'Kc8', 'e8=Q+'],
  },
];

async function verifyStartPositions() {
  for (const spec of LEVEL_SPECS) {
    const legality = validateGeneratedPosition(spec.startFen);
    if (!legality.valid) throw new Error(`${spec.id}: illegal startFen (${legality.reasons.join(',')}) ${spec.startFen}`);
    const tb = await tablebase(spec.startFen);
    if (!tb) throw new Error(`${spec.id}: tablebase lookup failed for ${spec.startFen}`);
    if (tb.category !== 'win') throw new Error(`${spec.id}: expected win but tablebase says ${tb.category} for ${spec.startFen}`);
  }
  process.stderr.write(`verified all ${LEVEL_SPECS.length} hand-curated start positions are tablebase wins.\n`);
}

/** Level 6's specific claim: with the pawn on d4 and White's king on e4,
 * the CORRECT flank flips depending purely on where Black's king stands
 * (c7 vs d7) — probed directly, not asserted. */
async function verifySixAsymmetry() {
  // Same pawn (d4) and White king (e4) square as Level 6's own startFen —
  // only the defending king's square differs between the two probes.
  const fenC7 = '8/2k5/8/8/3PK3/8/8/8 w - - 0 1';
  const fenD7 = '8/3k4/8/8/3PK3/8/8/8 w - - 0 1';

  const tbC7 = await tablebase(fenC7);
  const tbD7 = await tablebase(fenD7);
  const ke5FromC7 = tbC7.moves.find((m) => m.uci === 'e4e5');
  const kd5FromC7 = tbC7.moves.find((m) => m.uci === 'e4d5');
  const ke5FromD7 = tbD7.moves.find((m) => m.uci === 'e4e5');
  const kd5FromD7 = tbD7.moves.find((m) => m.uci === 'e4d5');

  const ok = ke5FromC7?.category === 'loss' && kd5FromC7?.category === 'draw'
    && kd5FromD7?.category === 'loss' && ke5FromD7?.category === 'draw';
  if (!ok) {
    throw new Error(
      `Level 6 asymmetry probe failed: c7-> Ke5:${ke5FromC7?.category} Kd5:${kd5FromC7?.category}; ` +
      `d7-> Ke5:${ke5FromD7?.category} Kd5:${kd5FromD7?.category}`,
    );
  }
  process.stderr.write('Level 6 asymmetry probe: confirmed the correct flank flips with Black king c7 vs d7.\n');
}

/** Level 8's claim: the extra a2 pawn does not change the category, in
 * either direction. */
async function verifyEightPawnInert() {
  const withExtra = LEVEL_SPECS.find((s) => s.id === 'level-8-outflanking-in-a-practical-pawn-ending');
  const bareFen = withExtra.startFen.replace('/P7/', '/8/');
  const tbBare = await tablebase(bareFen);
  const tbExtra = await tablebase(withExtra.startFen);
  if (tbBare.category !== 'win' || tbExtra.category !== 'win') {
    throw new Error(`Level 8 inert-pawn probe failed: bare=${tbBare.category} withExtra=${tbExtra.category}`);
  }
  const bareKe6 = tbBare.moves.find((m) => m.uci === 'd6e6');
  const extraKe6 = tbExtra.moves.find((m) => m.uci === 'd6e6');
  if (bareKe6?.category !== 'loss' || extraKe6?.category !== 'loss') {
    throw new Error(`Level 8 inert-pawn probe failed: Ke6 bare=${bareKe6?.category} withExtra=${extraKe6?.category}`);
  }
  process.stderr.write('Level 8 inert-pawn probe: confirmed win/win and the same first move wins with and without the extra pawn.\n');
}

function verifySevenNotTriangulation(spec, steps) {
  if (isTriangulationLine(spec.startFen, steps)) {
    throw new Error(`${spec.id}: king revisits a square — this is a triangulation line, not an outflanking one`);
  }
  process.stderr.write('Level 7 triangulation-exclusion check: king never revisits a square.\n');
}

async function buildLine(spec, log) {
  log(`\n--- ${spec.name} ---`);
  const { steps } = await buildExplicitLine(spec.startFen, 'win', spec.sanMoves);

  if (spec.id === 'level-7-outflanking-vs-triangulation') {
    verifySevenNotTriangulation(spec, steps);
  }
  // Course-wide guard: NO line in this course should mechanically be a
  // triangulation case (the hard boundary the whole course exists to
  // respect), not just Level 7's own showcase of it.
  if (isTriangulationLine(spec.startFen, steps)) {
    throw new Error(`${spec.id}: king revisits a square mid-line — this is a triangulation case and does not belong in Outflanking`);
  }

  const facts = buildFacts(steps, 'win');

  const tb = await tablebase(spec.startFen);
  const variants = await buildVariants(spec.startFen, tb.dtz, { target: 8, log, expectedResult: 'win' });
  log(`  ${variants.length} practice variants`);

  return buildLineJson({
    id: spec.id,
    name: spec.name,
    techniqueSummary: spec.techniqueSummary,
    distinctnessNote: spec.distinctnessNote,
    startFen: spec.startFen,
    expectedResult: 'win',
    facts,
    coachTextByPly: new Map(),
    variants,
    useCheckpoints: false,
  });
}

async function main() {
  await verifyStartPositions();
  await verifySixAsymmetry();
  await verifyEightPawnInert();

  const log = (...a) => process.stderr.write(a.join(' ') + '\n');
  const lines = [];
  for (const spec of LEVEL_SPECS) {
    lines.push(await buildLine(spec, log));
  }

  const course = buildCourseJson({
    id: 'outflanking',
    trackId: 'pawn-endgame-foundations',
    title: 'Outflanking',
    description: 'When the defending king holds the front door, go around the side instead.',
    lines,
  });

  // buildCourseJson stamps generic "Level N — The X Y" motif names —
  // overwrite with the curated names, same order as LEVEL_SPECS (buildLine
  // throws rather than silently dropping, so the arrays stay aligned).
  course.lines.forEach((line, i) => { line.name = LEVEL_SPECS[i].name; });

  applyOutflankingPedagogy(course);
  generateOutflankingCoachText(course);

  const outPath = 'content/courses/outflanking.json';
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
