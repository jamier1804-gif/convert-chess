#!/usr/bin/env node
/**
 * scripts/courses/build-philidor.mjs
 *
 * The Philidor Position: the key defensive drawing technique when the
 * defending king reaches the queening square in time and the defending
 * rook holds the 3rd rank until the pawn is forced to advance, then
 * switches to checking from behind. White is the DEFENDER here (holds
 * the draw) — same convention as Lucena's own rook-pawn-draw line:
 * expectedResult is always White's outcome, regardless of which side
 * actually has the pawn.
 *
 * Uses the checkpoint-free generic pipeline (no pawnFile given) — this
 * technique doesn't share Lucena's cut-off-king/king-out/build-bridge
 * vocabulary.
 */

import { runCourse } from './generate-course.mjs';

const lineSpecs = [
  {
    id: 'third-rank-defense',
    name: 'Third Rank Defense',
    techniqueSummary:
      'Rook vs rook and pawn, pawn not yet past the 5th rank. Keep your king in front of the queening square and ' +
      'your rook patrolling the 3rd rank — the attacking king can\'t cross it. Once the pawn is forced to the 6th ' +
      'rank, drop the rook back to check from behind: the attacking king can never escape the checks without giving ' +
      'up the pawn.',
    distinctnessNote:
      'The baseline Philidor setup: a central pawn, defending king already on the queening square, defending rook ' +
      'free to patrol the 3rd rank from the start.',
    startFen: '7r/8/4k3/4p3/8/R7/8/4K3 w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 16,
  },
  {
    id: 'rook-pawn-corner',
    name: 'Rook-Pawn Corner',
    techniqueSummary:
      'The same Philidor idea in the corner: a rook pawn instead of a central one. Less board to work with, but the ' +
      'same 3rd-rank barrier holds the draw.',
    distinctnessNote:
      'A rook-pawn (a-file) version of the Philidor defense — verifies the technique still holds right in the ' +
      'corner, where there\'s the least room to maneuver.',
    startFen: '7r/8/k7/p7/8/1R6/8/K7 w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 16,
  },
];

const courseSpec = {
  id: 'philidor-position',
  trackId: 'rook-endgames',
  title: 'The Philidor Position',
  description: 'The key drawing technique when the defending king reaches the queening square in time.',
  lineSpecs,
};

runCourse(courseSpec).then(({ shipped, dropped }) => {
  process.stderr.write(`\n=== ${courseSpec.title}: ${shipped.length} shipped, ${dropped.length} dropped ===\n`);
  for (const d of dropped) process.stderr.write(`  DROPPED: ${d.name} — ${d.droppedReason}\n`);
}).catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
