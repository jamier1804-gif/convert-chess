#!/usr/bin/env node
/**
 * scripts/courses/build-cutting-off-the-king.mjs
 *
 * Cutting Off the King: a curated 7-level curriculum replacing the old
 * 20-level auto-generated corpus (16 near-identical file-cutoff positions
 * differing only by file/gap/rank, 4 "defending rook" levels that were
 * really just "capture the hanging rook", and 62% of coachText exposing
 * oracle wording like "N moves preserve the win" — see
 * reports/course-audit-excluding-pawn-endgames.md).
 *
 * Most start positions and move lists come from the old corpus. Level 5 was
 * replaced after review because every legal first move in the old position
 * won, so the required move did not test the advertised technique.
 * buildExplicitLine below re-verifies every ply against the live tablebase.
 *
 * Curriculum, in order:
 *   1. The Rook Wall — introduces the cutoff idea itself (file-cutoff, bare king).
 *   2. Improve the King First — patience: there's no rush to push the pawn
 *      or build the wall before the attacking king is already active.
 *   3. Cutting Off Along a Rank — the identical idea rotated 90 degrees.
 *   4. Switch the Wall to Win the Rook — the "defending rook" is undefended;
 *      a check on a different file both wins it and keeps the king cut off.
 *   5. Find the Only Cutoff — against an active defending rook, only an
 *      immediate file cutoff wins; every other legal first move fails.
 *   6. Recognise the Exception — a spare defending rook (added to Level 3's
 *      exact geometry) turns the win into a draw by escaping the zugzwang the
 *      win depended on; see the probe note on this level's distinctnessNote.
 *      This is exactly the kind of "extra defending piece breaks the
 *      technique" subtlety Vancura Position and Short-Side Defence build a
 *      whole course around — here it's shown once, honestly, as the
 *      boundary of what this course's technique can promise, not developed
 *      further (that's those two courses' job).
 *   7. Final Test — the Level 4 pattern (switch the wall with check) on a new
 *      file/gap, with no coaching hints, to check it actually generalised.
 *
 * (Revised 2026-10-01: dropped the old Level 7, "Another File, Same Wall" —
 * its own distinctnessNote admitted it was "purely an extra rep" of Level 1
 * with no new idea, which is exactly the kind of level user feedback
 * flagged as feeling pointless. Level 8 renumbered to 7.)
 */

import { writeFileSync } from 'node:fs';
import { setTablebaseBackend, saveTbCache, quitTablebase } from './lib/tablebase.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';
import { buildExplicitLine } from './lib/outflankingLine.mjs';
import { buildVariants } from './variants.mjs';
import { buildFacts } from './facts.mjs';
import { buildLineJson, buildCourseJson } from './output.mjs';
import { generateCuttingOffCoachText } from './lib/cuttingOffCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend(process.env.TABLEBASE_BACKEND === 'local' ? 'local' : 'remote');

const LEVEL_SPECS = [
  {
    id: 'level-1-the-rook-wall',
    name: 'Level 1 — The Rook Wall',
    techniqueSummary: 'A rook standing on an open file creates a wall the enemy king can never cross, because stepping onto that file means walking into check.',
    distinctnessNote: 'The course opener: file-cutoff, gap of 2 files between the rook and the defending king, bare king, pawn already on its third rank. Nothing to distract from the core idea.',
    startFen: '8/8/8/7k/8/5P2/5K2/5R2 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Rg1', 'Kh6', 'f4', 'Kh5', 'f5', 'Kh6', 'f6', 'Kh7', 'f7', 'Kh8', 'f8=Q+'],
  },
  {
    id: 'level-2-improve-the-king-first',
    name: 'Level 2 — Improve the King First',
    techniqueSummary: 'With the defending king still far away, there is no rush — bring your own king up before spending a move on the wall or the pawn.',
    distinctnessNote: 'File-cutoff, gap of 3 (one more than Level 1), bare king starting further back. The extra distance means White can afford Kf3 before Rg1 — a genuine "which move first" decision Level 1 did not have.',
    startFen: '8/8/8/8/7k/4P3/4K3/4R3 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kf3', 'Kh5', 'Rg1', 'Kh6', 'e4', 'Kh7', 'e5', 'Kh6', 'e6', 'Kh7', 'e7', 'Kh6', 'e8=Q'],
  },
  {
    id: 'level-3-cutting-off-along-a-rank',
    name: 'Level 3 — Cutting Off Along a Rank',
    techniqueSummary: 'The exact same wall works sideways: a rook on a rank seals the king off just as completely as a rook on a file.',
    distinctnessNote: 'Rank-cutoff instead of file-cutoff, king already on the far side of the board so White needs to activate its own king while the rook shifts between safe cutoff ranks.',
    startFen: '8/8/2k5/8/1R6/8/3P4/3K4 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Re4', 'Kd5', 'Rg4', 'Kc5', 'Re4', 'Kc6', 'Re2', 'Kc5', 'Kc2', 'Kb6', 'Re5', 'Ka6', 'd4', 'Kb6', 'Re2', 'Kc6'],
  },
  {
    id: 'level-4-switch-the-wall-to-win-the-rook',
    name: 'Level 4 — Switch the Wall to Win the Rook',
    techniqueSummary: 'When the defending king stands in front of an undefended rook, a checking move on their shared file can create a winning skewer.',
    distinctnessNote: 'First level with a defending rook. Rg1+ attacks the king through the g-file; once the king moves away, the rook on g8 is exposed to Rxg8. The same move also establishes the g-file cutoff used during the conversion.',
    startFen: '6r1/8/8/8/6k1/4P3/4K3/4R3 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Rg1+', 'Kh3', 'Rxg8', 'Kh4', 'e4', 'Kh5', 'e5', 'Kh6', 'e6', 'Kh7', 'Rg1', 'Kh8', 'e7', 'Kh7', 'e8=Q'],
  },
  {
    id: 'level-5-wider-gap-more-room',
    name: 'Level 5 — Find the Only Cutoff',
    techniqueSummary: 'When the defending king is ready to approach, the rook may need to build the wall immediately before the pawn can advance.',
    distinctnessNote: 'First position with both an active defending rook and no tactical skewer. Rg1 is the only winning move: it seals the king on the h-file before White advances. Every other legal first move draws or loses according to the tablebase.',
    startFen: 'r7/8/8/8/3P3k/6R1/2K5/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Rg1', 'Ra3', 'd5', 'Re3', 'd6', 'Rf3', 'd7', 'Kh3', 'd8=Q'],
  },
  {
    id: 'level-6-recognise-the-exception',
    name: 'Level 6 — Recognise the Exception',
    techniqueSummary: 'A cutoff controls the king, but it does not stop a defending rook from moving in front of the pawn and blockading it.',
    distinctnessNote: 'Same rank-cutoff geometry as Level 3, but Black also has a rook on h8. After d4, Kd6 and d5, the rook plays Rd8 and blockades the pawn from the front. The added rook flips the position from a win to a draw because the cutoff only restricts the king.',
    startFen: '7r/8/2k5/8/1R6/8/3P4/3K4 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['d4', 'Kd6', 'd5', 'Rd8'],
  },
  {
    id: 'level-7-final-test',
    name: 'Level 7 — Final Test',
    techniqueSummary: 'White to move and win.',
    distinctnessNote: 'Final test, no hints: the same "switch the wall with check to win a hanging rook" pattern as Level 4, on a different file and gap, to check it actually generalised rather than being memorised for one exact position.',
    startFen: '5r2/8/8/8/5k2/3P4/3K4/3R4 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Rf1+', 'Kg5', 'Rxf8', 'Kg6', 'Rf2', 'Kh6', 'd4', 'Kh5', 'd5', 'Kg4', 'Rf8', 'Kg3', 'd6', 'Kg4', 'd7', 'Kh5'],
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
    const tb = (await import('./lib/tablebase.mjs')).tablebase;
    const tbResult = await tb(spec.startFen);
    variants = await buildVariants(spec.startFen, tbResult.dtz, { target: 6, log, expectedResult: spec.expectedResult });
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
    id: 'cutting-off-the-king',
    trackId: 'rook-endgames',
    title: 'Cutting Off the King',
    description: 'Using a rook to build a wall the enemy king can never cross, so your own king and pawn can win the game undisturbed.',
    lines,
  });

  course.lines.forEach((line, i) => { line.name = LEVEL_SPECS[i].name; });

  generateCuttingOffCoachText(course);

  const completionTexts = [
    ['The rook built a file wall.', 'By controlling the g-file, it kept Black’s King away while the pawn promoted.', 'Cut off the King, then advance without interference.'],
    ['Improve before you commit.', 'Because Black was far away, White activated the King before building the rook wall and pushing the pawn.', 'Use spare time to improve your King.'],
    ['A rook can cut along ranks as well as files.', 'Shift the rook along the controlled rank when the King approaches, then rebuild the wall farther forward when possible.', 'Keep the barrier; change the rook’s square.'],
    ['The check created a skewer.', 'Black’s King had to leave the g-file, exposing the undefended rook behind it.', 'Check the King, win the rook, keep the cutoff.'],
    ['The immediate cutoff was essential.', 'Rg1 kept Black’s King on the h-file, allowing the pawn to advance despite the active defending rook.', 'Build the wall before the King crosses it.'],
    ['The cutoff was not enough.', 'It restricted Black’s King, but Black’s rook could still blockade the pawn from the front.', 'A rook wall controls the King—not every defending piece.'],
    ['Cutting Off the King complete.', 'Use the rook to restrict the King, keep the rook safe when it is approached, and exploit checks that gain time or create a skewer.', 'Build the wall, improve the King, then advance.'],
  ];
  course.lines.forEach((line, index) => {
    line.completionText = completionTexts[index].join('\n\n');
  });

  const outPath = 'content/courses/cutting-off-the-king.json';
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
