#!/usr/bin/env node
/**
 * scripts/courses/build-short-side-defense.mjs
 *
 * Short-Side Defense: the defending king couldn't reach the queening
 * square in time and got pushed to the far (short) side of the board.
 * The defending rook checks from that same short side instead — the
 * attacking king has too little room over there to escape the checks
 * without blocking with its own rook, which trades down to a draw.
 * White is the DEFENDER here — same convention as Philidor/Vancura.
 *
 * Uses the checkpoint-free generic pipeline (no pawnFile given).
 */

import { runCourse } from './generate-course.mjs';

const lineSpecs = [
  {
    id: 'short-side-checks',
    name: 'Short-Side Checks',
    techniqueSummary:
      'The defending king is stuck on the short side of the board, away from the pawn, with the attacking rook ' +
      'cutting it off from crossing back. Instead of trying to get back, the defending rook checks from that same ' +
      'short side — there\'s too little room over there for the attacking king to hide, so it eventually has to ' +
      'block with its own rook, trading into a drawn king-and-pawn ending or losing the pawn outright.',
    distinctnessNote:
      'The baseline short-side setup: central pawn, attacking king and rook already dominant, defending king and ' +
      'rook both confined to the kingside (short) side of the board.',
    startFen: '6K1/8/2k5/4p3/8/7R/r7/8 w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 16,
  },
  {
    id: 'short-side-corner',
    name: 'Short-Side Corner',
    techniqueSummary:
      'The same defense with the defending king pushed all the way into the corner. Even in the tightest possible ' +
      'space, the short-side checks hold the draw.',
    distinctnessNote:
      'A corner variation — defending king on h8 instead of g8, defending rook on g1 instead of h3 — verifying ' +
      'the technique still holds with the least possible room to maneuver.',
    startFen: '7K/8/2k5/4p3/8/8/r7/6R1 w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 16,
  },
];

const courseSpec = {
  id: 'short-side-defense',
  trackId: 'rook-endgames',
  title: 'Short-Side Defense',
  description: 'Defending rook endgames by giving checks from the short side.',
  lineSpecs,
};

runCourse(courseSpec).then(({ shipped, dropped }) => {
  process.stderr.write(`\n=== ${courseSpec.title}: ${shipped.length} shipped, ${dropped.length} dropped ===\n`);
  for (const d of dropped) process.stderr.write(`  DROPPED: ${d.name} — ${d.droppedReason}\n`);
}).catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
