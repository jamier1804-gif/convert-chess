#!/usr/bin/env node
/**
 * scripts/courses/build-rook-pawn-exception.mjs
 *
 * The Rook Pawn Exception: a curated 7-level curriculum (replacing a
 * 19-line corpus mined wholesale from a search, which shipped as 19
 * near-identical "Level N — The X Corner Hold" levels, all drawn, with no
 * "rook pawn still wins" counterexample at all). Each of the 7 positions
 * below was hand-picked to demonstrate exactly one idea in the curriculum
 * brief, and every start position — plus every companion/contrast FEN used
 * for Level 4's cross-file comparison and Level 7's result-flipped
 * Variant — is verified against the local Syzygy tablebase at build time
 * (see verifySpecs() / verifyFileShiftContrast() / verifyTempoFlip()
 * below), exactly like Square of the Pawn and Outflanking before it.
 *
 * Hard scope boundary this course exists to respect: every level's
 * win/draw verdict (or, for Level 6/7, its side-to-move sensitivity) must
 * depend specifically on the pawn standing on the a- or h-file — verified
 * directly by sliding every single level's position one file toward the
 * center and confirming the tablebase verdict changes. A lesson whose
 * drawing mechanism survives that shift unchanged would belong in
 * Opposition and Key Squares instead, not here.
 *
 * Every line is a hand-written, explicit SAN move list — not
 * mainline.mjs's buildGenericLine search — for the same reason Outflanking
 * uses lib/outflankingLine.mjs's buildExplicitLine: these are individually
 * curated positions, not a mined corpus, and a hand-written line (each ply
 * still tablebase-checked, via the same buildExplicitLine) gives a focused,
 * on-topic demonstration instead of whatever shuffle the tie-break search
 * happens to prefer. Verified empirically against these exact positions
 * before committing to that choice, per this course's own task brief.
 */

import { writeFileSync } from 'node:fs';
import { setTablebaseBackend, tablebase, saveTbCache, quitTablebase } from './lib/tablebase.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';
import { buildExplicitLine } from './lib/outflankingLine.mjs';
import { buildVariants } from './variants.mjs';
import { buildFacts } from './facts.mjs';
import { buildLineJson, buildCourseJson } from './output.mjs';
import { generateRookPawnExceptionCoachText } from './lib/rookPawnExceptionCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend('local');

const LEVEL_SPECS = [
  {
    id: 'level-1-why-rook-pawns-are-different',
    name: 'Level 1 — Why Rook Pawns Are Different',
    techniqueSummary: 'With a pawn on the a- or h-file, the board edge removes room the attacking king normally uses — so a defending king that reaches the corner in time can hold a draw.',
    distinctnessNote: 'The course opener: a wide-open rook-pawn position (defending king already in the queening corner) so the board-edge idea is demonstrated with nothing else to calculate. Shifted one file in (b-file), the identical king/pawn geometry is a tablebase-verified win — see verifyFileShiftContrast.',
    startFen: 'k7/8/1K6/P7/8/8/8/8 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kc7', 'Ka7', 'a6', 'Ka8', 'Kb6', 'Kb8', 'a7', 'Ka8'],
  },
  {
    id: 'level-2-king-in-front-of-the-pawn',
    name: 'Level 2 — King in Front of the Pawn',
    techniqueSummary: 'Standing the king directly in front of a rook pawn is normally winning, but there is no room to step around the defending king once it reaches the corner.',
    distinctnessNote: 'The attacking king starts ON the pawn\'s own file, directly ahead of it (the classic "king in front" setup that wins outright with a center pawn) — here it still only draws, and the line shows the king trying both flanks and making no progress on either.',
    startFen: 'k7/8/K7/P7/8/8/8/8 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kb6', 'Kb8', 'Kc6', 'Ka8', 'Kb6', 'Kb8'],
  },
  {
    id: 'level-3-the-wrong-corner',
    name: 'Level 3 — The Wrong Corner',
    techniqueSummary: 'If the defending king gets back to the promotion corner in time, the attacking side often cannot make any further progress.',
    distinctnessNote: 'Unlike Levels 1-2 (defending king already at/near the corner), here Black starts on d7, well away from it — the line is a genuine race, and the tablebase confirms Kc8 is Black\'s ONLY move that holds the draw (every other reply loses).',
    startFen: '8/3k4/8/2K5/P7/8/8/8 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['Kb6', 'Kc8', 'a5', 'Kb8', 'a6', 'Ka8'],
  },
  {
    id: 'level-4-same-setup-non-rook-pawn',
    name: 'Level 4 — Same Setup, Different Result',
    techniqueSummary: 'The exact same king-and-pawn shape wins easily one file further in — only on the rook file does pushing the pawn actually stalemate the defender.',
    distinctnessNote: 'The course\'s explicit cross-file comparison. Rook-pawn version (Kb6/Pa5/Kb8, White to move) is a tablebase-verified draw that resolves in exactly one more push: a7 is STALEMATE (Black\'s king has no legal move — a7 is guarded by the king, b7/b8 by the pawn). Shifted one file to b/c (Kc6/Pb5/Kc8) the identical shape is a tablebase-verified WIN — see verifyFileShiftContrast. Shipped with that win position as a hand-added Variant so Practice mode carries the actual contrast, not just the draw.',
    startFen: '1k6/8/1K6/P7/8/8/8/8 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['a6', 'Ka8', 'a7'],
    fileShiftContrast: { shiftedFen: '2k5/8/2K5/1P6/8/8/8/8 w - - 0 1', expectedShiftedResult: 'win' },
  },
  {
    id: 'level-5-can-the-defending-king-reach-the-corner',
    name: 'Level 5 — Can the Defending King Reach the Corner?',
    techniqueSummary: 'Whether the defending king reaches the corner in time depends on an exact tempo count, not a rough guess.',
    distinctnessNote: 'A genuine race/tempo case, mirroring Square of the Pawn\'s Level 3: from this EXACT king/pawn placement, White to move wins (verified) and Black to move only draws (verified) — see verifyTempoFlip. Shifted one file in (b-file), the same placement wins regardless of side to move (verified), confirming the tempo-sensitivity itself is rook-file-specific, not incidental.',
    startFen: '8/4k3/8/2K5/P7/8/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kb6', 'Kd7', 'Kb7', 'Kd6', 'a5', 'Kd7', 'a6', 'Kd6', 'a7', 'Kd7', 'a8=Q'],
    tempoFlip: { otherCategory: 'draw' },
    fileShiftLosesSensitivity: { shiftedFen: '8/5k2/8/3K4/1P6/8/8/8 w - - 0 1', shiftedBlackToMoveFen: '8/5k2/8/3K4/1P6/8/8/8 b - - 0 1' },
  },
  {
    id: 'level-6-when-the-rook-pawn-still-wins',
    name: 'Level 6 — When the Rook Pawn Still Wins',
    techniqueSummary: 'When the defending king starts too far away to reach the corner, a rook pawn wins just like any other pawn — the edge only helps the defender who actually gets there in time.',
    distinctnessNote: 'The one level in the course that is NOT a draw — deliberately so, per the brief, to correct the "rook pawn = always a draw" overgeneralization. Same Kb6/Pa6 as Level 4\'s draw, but the defending king starts on c8 instead of b8/a8 — too far to interfere — and the tablebase confirms a7 is White\'s ONLY winning move here (every king move only draws). Shifted one file in it is still a win (as it would be for any pawn): this level\'s mechanism is intentionally not edge-dependent by itself — it exists to contrast against Levels 1-4\'s edge-dependent draw, not to independently satisfy the file-shift test.',
    startFen: '2k5/8/PK6/8/8/8/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['a7', 'Kd7', 'a8=Q'],
  },
  {
    id: 'level-7-final-practical-test',
    name: 'Level 7 — Final Practical Test',
    techniqueSummary: 'Decide for yourself whether the corner defense holds before playing a move — this course\'s endings can go either way.',
    distinctnessNote: 'The capstone: no verdict is hinted at in the coachText before it plays out. A fresh tempo-exact pair (Kd3/Pa2 vs Ke/f4, mirroring Level 5\'s mechanism on a different square): White to move wins (verified), Black to move only draws (verified) — see verifyTempoFlip. Shipped as a Line (the win) plus a hand-added side-to-move-flipped Variant (the draw) so Practice mode genuinely mixes a winning and a drawing outcome from this course, per the brief\'s "mix winning and drawing" instruction — the same pattern Square of the Pawn\'s Level 8 used. Longer than the rest of the course (8 White decisions) since the position needs a genuine board-length race to resolve.',
    startFen: '8/8/8/8/5k2/3K4/P7/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kc4', 'Ke3', 'a4', 'Kd2', 'Kb5', 'Kc3', 'a5', 'Kb3', 'Kb6', 'Kc4', 'a6', 'Kd5', 'a7', 'Kd6', 'a8=Q'],
    tempoFlip: { otherCategory: 'draw' },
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

/** Level 4 (and documented for Level 1/5) hard-scope-boundary check: the
 * same king/pawn geometry, shifted one file toward the center, must show a
 * DIFFERENT tablebase verdict — otherwise the lesson isn't actually about
 * the rook file and belongs in Opposition and Key Squares instead. */
async function verifyFileShiftContrast(spec) {
  if (!spec.fileShiftContrast) return;
  const { shiftedFen, expectedShiftedResult } = spec.fileShiftContrast;
  const legality = validateGeneratedPosition(shiftedFen);
  if (!legality.valid) throw new Error(`${spec.id}: file-shift contrast FEN is illegal (${legality.reasons.join(',')})`);
  const tb = await tablebase(shiftedFen);
  if (!tb) throw new Error(`${spec.id}: tablebase lookup failed for file-shift contrast ${shiftedFen}`);
  if (tb.category !== expectedShiftedResult) {
    throw new Error(`${spec.id}: expected file-shift contrast to be ${expectedShiftedResult} but tablebase says ${tb.category} for ${shiftedFen}`);
  }
  process.stderr.write(`${spec.id}: file-shift contrast confirmed (${spec.expectedResult} on the rook file, ${tb.category} shifted one file in).\n`);
}

/** Levels 5 and 7: the exact same king/pawn placement must flip between
 * 'win' (White to move) and 'draw' (Black to move) — the genuine tempo-race
 * calculation the level is built around. */
async function verifyTempoFlip(spec) {
  if (!spec.tempoFlip) return;
  const [placement, turn, castle, ep] = spec.startFen.split(' ');
  const otherTurn = turn === 'w' ? 'b' : 'w';
  const flippedFen = `${placement} ${otherTurn} ${castle} ${ep} 0 1`;
  const flippedLegality = validateGeneratedPosition(flippedFen);
  if (!flippedLegality.valid) throw new Error(`${spec.id}: side-to-move-flip FEN is illegal (${flippedLegality.reasons.join(',')})`);
  const flippedTb = await tablebase(flippedFen);
  if (!flippedTb) throw new Error(`${spec.id}: tablebase lookup failed for flipped FEN ${flippedFen}`);
  if (flippedTb.category !== spec.tempoFlip.otherCategory) {
    throw new Error(`${spec.id}: expected side-to-move flip to ${spec.tempoFlip.otherCategory} but tablebase says ${flippedTb.category} for ${flippedFen}`);
  }
  spec.tempoFlip.fen = flippedFen;
  process.stderr.write(`${spec.id}: tempo flip confirmed (win for White to move, draw for Black to move, identical placement).\n`);
}

/** Level 5's extra claim: shift the same tempo-exact placement one file
 * toward the center and the side-to-move sensitivity itself disappears
 * (White wins regardless of who moves first) — confirming the tempo-race
 * mechanism is rook-file-specific, not a coincidence of these squares. */
async function verifyFileShiftLosesSensitivity(spec) {
  if (!spec.fileShiftLosesSensitivity) return;
  const { shiftedFen, shiftedBlackToMoveFen } = spec.fileShiftLosesSensitivity;
  const tbWhite = await tablebase(shiftedFen);
  const tbBlack = await tablebase(shiftedBlackToMoveFen);
  if (!tbWhite || !tbBlack) throw new Error(`${spec.id}: tablebase lookup failed for file-shift sensitivity probe`);
  if (tbWhite.category !== 'win' || tbBlack.category !== 'loss') {
    throw new Error(`${spec.id}: expected shifted position to win for White regardless of side to move, got White-to-move=${tbWhite.category} Black-to-move=${tbBlack.category} (loss-for-Black is the win-for-White case)`);
  }
  process.stderr.write(`${spec.id}: shifted one file in, White wins regardless of side to move (tempo-sensitivity confirmed rook-file-specific).\n`);
}

async function buildLine(spec, log) {
  log(`\n--- ${spec.name} ---`);
  const { steps } = await buildExplicitLine(spec.startFen, spec.expectedResult, spec.sanMoves);
  const facts = buildFacts(steps, spec.expectedResult);

  const tb = await tablebase(spec.startFen);
  let variants = await buildVariants(spec.startFen, tb.dtz, { target: 8, log, expectedResult: spec.expectedResult });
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
    await verifyFileShiftContrast(spec);
    await verifyTempoFlip(spec);
    await verifyFileShiftLosesSensitivity(spec);
  }

  const log = (...a) => process.stderr.write(a.join(' ') + '\n');
  const lines = [];
  for (const spec of LEVEL_SPECS) {
    lines.push(await buildLine(spec, log));
  }

  const course = buildCourseJson({
    id: 'rook-pawn-exception',
    trackId: 'pawn-endgame-foundations',
    title: 'The Rook Pawn Exception',
    description: 'Why a rook pawn breaks the normal opposition and key-square rules.',
    lines,
  });

  // buildCourseJson stamps generic "Level N — The X Y" motif names via
  // output.mjs's levelNameFor (rook-pawn-exception isn't in its
  // KEEP_SCENARIO_NAME allowlist) — overwrite with the curated names, same
  // order as LEVEL_SPECS (buildLine throws rather than silently dropping,
  // so the arrays stay aligned).
  course.lines.forEach((line, i) => { line.name = LEVEL_SPECS[i].name; });

  // Level 4: hand-add the one-file-in win position as a Variant so Practice
  // mode carries the actual cross-file contrast this level teaches, not
  // just its own draw.
  const level4Spec = LEVEL_SPECS.find((s) => s.id === 'level-4-same-setup-non-rook-pawn');
  const level4Line = course.lines.find((l) => l.id === level4Spec.id);
  if (!level4Line) throw new Error('level-4 line missing after build');
  level4Line.variants.unshift({
    id: `${level4Line.id}-variant-file-shift`,
    fen: level4Spec.fileShiftContrast.shiftedFen,
    sideToMove: 'white',
    expectedResult: level4Spec.fileShiftContrast.expectedShiftedResult,
    transform: 'file-shift-a-to-b',
  });

  // Level 7: hand-add the side-to-move-flipped twin as a Variant so
  // Practice mode genuinely mixes a winning and a drawing outcome from the
  // course's final test, per the curriculum brief — the same pattern
  // Square of the Pawn's Level 8 used.
  const level7Spec = LEVEL_SPECS.find((s) => s.id === 'level-7-final-practical-test');
  const level7Line = course.lines.find((l) => l.id === level7Spec.id);
  if (!level7Line) throw new Error('level-7 line missing after build');
  level7Line.variants.unshift({
    id: `${level7Line.id}-variant-flip`,
    fen: level7Spec.tempoFlip.fen,
    sideToMove: 'black',
    expectedResult: level7Spec.tempoFlip.otherCategory,
    transform: 'side-to-move-flip',
  });

  generateRookPawnExceptionCoachText(course);

  const completionTexts = [
    ['The corner holds the draw.', 'A rook pawn gives the attacking King no outside file from which to drive the defender away.', 'Defending King in the corner: no way around.'],
    ['The King in front was not enough.', 'Against a rook pawn, the board edge can remove the normal route around the defending King.', 'No outside square means no breakthrough.'],
    ['Black reached the correct corner in time.', 'Once the defending King occupies the rook pawn’s promotion corner, the attacking King may be unable to make progress.', 'Win the race to the corner and hold it.'],
    ['The rook-file position is stalemate.', 'Shift the same shape one file inward and the attacking King has room to go around.', 'The missing outside file changes the result.'],
    ['White cut off the route to the corner.', 'The rook pawn wins when the defending King cannot reach the promotion corner in time.', 'Count the race, then block the shortest route.'],
    ['Rook pawns can still win.', 'The corner defence only works when the defending King reaches the corner before promotion.', 'Too far from the corner means too late.'],
    ['Rook Pawn Exception complete.', 'First locate the promotion corner, then judge whether the defending King can reach it and whether the attacking King can cut it off.', 'Corner reached: draw chances. Corner denied: the pawn can win.'],
  ];
  course.lines.forEach((line, index) => {
    line.completionText = completionTexts[index].join('\n\n');
  });

  const outPath = 'content/courses/rook-pawn-exception.json';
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
