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
  {
    id: 'reaching-the-third',
    name: 'Reaching the Third Rank',
    techniqueSummary:
      'The rook doesn\'t start on the 3rd rank — it has to get there before the attacking king cuts it off. This is ' +
      'the mistake that loses the position for real players: dawdling and letting the pawn advance before the rook ' +
      'reaches its post. Get there first, then hold.',
    distinctnessNote:
      'The defending rook starts on the back rank instead of the 3rd — shows the scramble to reach the barrier ' +
      'rank in time, which is where the technique actually goes wrong for people who don\'t know it.',
    startFen: '8/2K5/8/2p5/2k5/8/8/r6R w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 16,
  },
  {
    id: 'sixth-rank-switch',
    name: 'The Sixth-Rank Switch',
    techniqueSummary:
      'The pawn has already been forced to the 6th rank — the 3rd-rank barrier isn\'t available anymore. This is ' +
      'the moment to drop the rook behind the pawn and start checking from there instead: the attacking king can ' +
      'never escape the checks without giving the pawn up.',
    distinctnessNote:
      'Starts past the critical moment (pawn already on the 6th) instead of before it — the exact position where ' +
      'the defense has to switch methods.',
    startFen: '7r/4K3/4p3/4k3/8/1R6/8/8 w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 16,
  },
  {
    id: 'early-approach',
    name: 'Early Approach',
    techniqueSummary:
      'The pawn is still on the 4th — plenty of time. Get the king to the queening square and the rook to the 3rd ' +
      'rank before the attacker even arrives, and the position holds itself.',
    distinctnessNote:
      'An f-file pawn still on the 4th rank (earlier than the baseline setup), with the defending king only one ' +
      'step from the queening square — shows the defense being set up rather than already in place.',
    startFen: '8/5K2/8/8/5p2/5k2/8/R6r w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 16,
  },
  {
    id: 'b-file-ready',
    name: 'B-File, Rook Already Set',
    techniqueSummary:
      'A different file, with the rook already on the 3rd rank and the defending king one step from the queening ' +
      'square — confirms the technique isn\'t an e-file quirk.',
    distinctnessNote:
      'A b-file pawn with the defending rook already in position on the 3rd rank — a different file from every ' +
      'other line, with the rook ready rather than having to scramble.',
    startFen: 'r7/1K6/8/1p6/1k6/6R1/8/8 w - - 0 1',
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
