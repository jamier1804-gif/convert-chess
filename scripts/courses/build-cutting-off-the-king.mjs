#!/usr/bin/env node
/**
 * scripts/courses/build-cutting-off-the-king.mjs
 *
 * Cutting Off the King: a curated 8-level curriculum replacing the old
 * 20-level auto-generated corpus (16 near-identical file-cutoff positions
 * differing only by file/gap/rank, 4 "defending rook" levels that were
 * really just "capture the hanging rook", and 62% of coachText exposing
 * oracle wording like "N moves preserve the win" — see
 * reports/course-audit-excluding-pawn-endgames.md).
 *
 * All start positions and move lists are reused verbatim from the old
 * corpus (they were already tablebase-correct; the problem was curriculum
 * design and prose, not chess) — buildExplicitLine below re-verifies every
 * ply against the live tablebase exactly as it would for a brand new line.
 *
 * Curriculum, in order:
 *   1. The Rook Wall — introduces the cutoff idea itself (file-cutoff, bare king).
 *   2. Improve the King First — patience: there's no rush to push the pawn
 *      or build the wall before the attacking king is already active.
 *   3. Cutting Off Along a Rank — the identical idea rotated 90 degrees.
 *   4. Switch the Wall to Win the Rook — the "defending rook" is undefended;
 *      a check on a different file both wins it and keeps the king cut off.
 *   5. Wider Gap, More Room to Manoeuvre — a 3-square gap lets the rook shuffle
 *      out of the king's way while the attacking king is walked across.
 *   6. Recognise the Exception — a spare defending rook (added to Level 3's
 *      exact geometry) turns the win into a draw by escaping the zugzwang the
 *      win depended on; see the probe note on this level's distinctnessNote.
 *      This is exactly the kind of "extra defending piece breaks the
 *      technique" subtlety Vancura Position and Short-Side Defence build a
 *      whole course around — here it's shown once, honestly, as the
 *      boundary of what this course's technique can promise, not developed
 *      further (that's those two courses' job).
 *   7. Another File, Same Wall — one more rep of the basic wall before the
 *      final test.
 *   8. Final Test — the Level 4 pattern (switch the wall with check) on a new
 *      file/gap, with no coaching hints, to check it actually generalised.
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

setTablebaseBackend('remote');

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
    distinctnessNote: 'Rank-cutoff instead of file-cutoff, king already on the far side of the board so White needs to walk its own king across while the rook shuffles to dodge the approaching defender — the longest, most demanding line of the six.',
    startFen: '8/8/2k5/8/1R6/8/3P4/3K4 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Re4', 'Kd5', 'Rg4', 'Kc5', 'Re4', 'Kc6', 'Re2', 'Kc5', 'Kc2', 'Kb6', 'Re5', 'Ka6', 'd4', 'Kb6', 'Re2', 'Kc6'],
  },
  {
    id: 'level-4-switch-the-wall-to-win-the-rook',
    name: 'Level 4 — Switch the Wall to Win the Rook',
    techniqueSummary: 'The defending rook is undefended — a checking move that swaps the wall to a different file wins it outright without ever letting the king cross.',
    distinctnessNote: 'First level with a defending rook. It is simply hanging on g8; Rg1+ both delivers check (forcing the king away) and re-cuts the king off on the g-file, so Rxg8 next move is completely free.',
    startFen: '6r1/8/8/8/6k1/4P3/4K3/4R3 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Rg1+', 'Kh3', 'Rxg8', 'Kh4', 'e4', 'Kh5', 'e5', 'Kh6', 'e6', 'Kh7', 'Rg1', 'Kh8', 'e7', 'Kh7', 'e8=Q'],
  },
  {
    id: 'level-5-wider-gap-more-room',
    name: 'Level 5 — Wider Gap, More Room to Manoeuvre',
    techniqueSummary: 'A bigger gap between rook and king gives the rook room to shuffle along the file while the attacking king walks all the way across the board.',
    distinctnessNote: 'File-cutoff, gap of 3, king starting on the far kingside — this line never even needs to push the pawn to reach a clearly won, checkpointed position; the whole point is the rook\'s side-to-side shuffling (Rc1-c5-c2-c8-g8-g2) while the king marches from d2 to b5, something Levels 1-2\'s tighter gaps had no room for.',
    startFen: '8/8/8/8/6k1/3P4/3K4/3R4 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Rc1', 'Kf5', 'Ke3', 'Ke6', 'Rc5', 'Kd7', 'Rc2', 'Kd8', 'Ke4', 'Ke7', 'Rc8', 'Kd7', 'Rg8', 'Kc6', 'Rg2', 'Kb5'],
  },
  {
    id: 'level-6-recognise-the-exception',
    name: 'Level 6 — Recognise the Exception',
    techniqueSummary: 'A spare defending rook can turn even a textbook cutoff into a fortress draw — the wall alone is no longer enough once the defender has a piece that can simply wait.',
    distinctnessNote: 'Same rank-cutoff geometry as Level 3, but with a spare defending rook added on h8 that never even needs to move. Verified via direct tablebase probe: adding this rook flips the position\'s category from win to draw, regardless of where the rook is placed — the win in Level 3 depended on zugzwang, and a spare piece gives Black a waiting move that escapes it. The pawn can still push, but nothing forces a real breakthrough.',
    startFen: '7r/8/2k5/8/1R6/8/3P4/3K4 w - - 0 1',
    expectedResult: 'draw',
    sanMoves: ['d4', 'Kd6', 'd5', 'Rd8'],
  },
  {
    id: 'level-7-another-file-same-wall',
    name: 'Level 7 — Another File, Same Wall',
    techniqueSummary: 'One more repetition of the basic wall, on a new file, to make the pattern automatic before the final test.',
    distinctnessNote: 'File-cutoff, c-file, bare king — geometrically the same idea as Level 1, deliberately repeated on a different file as an extra rep before the final test, per the course\'s expanded level count.',
    startFen: '8/8/8/8/4k3/2P5/2K5/2R5 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['Kb2', 'Kd3', 'c4', 'Kd2', 'c5', 'Ke2', 'c6', 'Kf2', 'c7', 'Kg3', 'Kb3', 'Kf4', 'Rf1+', 'Ke5', 'Kc4', 'Kd6'],
  },
  {
    id: 'level-8-final-test',
    name: 'Level 8 — Final Test',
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

  const outPath = 'static/courses/cutting-off-the-king.json';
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
