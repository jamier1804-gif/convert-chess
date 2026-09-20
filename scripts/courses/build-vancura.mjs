#!/usr/bin/env node
/**
 * scripts/courses/build-vancura.mjs
 *
 * The Vancura Defense: rook down a pawn but the pawn isn't a rook pawn,
 * draws by attacking the pawn from the side (cutting the attacking king
 * off the queening file) and giving checks from a distance once the
 * attacking rook steps in front to shield the pawn. White is the
 * DEFENDER here — same convention as Philidor: expectedResult is always
 * White's outcome, regardless of which side actually has the pawn.
 *
 * Uses the checkpoint-free generic pipeline (no pawnFile given).
 */

import { runCourse } from './generate-course.mjs';

const lineSpecs = [
  {
    id: 'vancura-defense',
    name: 'Vancura Defense',
    techniqueSummary:
      'Rook vs rook and pawn, pawn on the 6th rank but not a rook pawn. Attack the pawn from the side rank ' +
      'instead of blockading in front of it — the attacking king can never both defend the pawn and escort it, ' +
      'and once the attacking rook has to step in front to shield the pawn from your side-attack, you start ' +
      'checking it from a distance, forever.',
    distinctnessNote:
      'The baseline Vancura setup: a c-pawn on the 6th, defending rook already attacking it from the side rank, ' +
      'defending king cut off on the back rank.',
    startFen: '8/2k5/2p4R/8/8/8/8/r5K1 w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 16,
  },
  {
    id: 'vancura-d-file',
    name: 'D-File Vancura',
    techniqueSummary:
      'Same idea, one file over: the pawn is on d6 instead of c6, and the attacking king starts further back. ' +
      'The side-attack and distance-checks hold exactly the same way.',
    distinctnessNote:
      'A d-file version starting with the attacking king further from the action, verifying the technique still ' +
      'holds before the attacking king has fully advanced.',
    startFen: '8/3k4/3p4/8/7R/8/8/r5K1 w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 16,
  },
];

const courseSpec = {
  id: 'vancura-position',
  trackId: 'rook-endgames',
  title: 'The Vancura Defense',
  description: 'Drawing a rook-pawn-down endgame by attacking the pawn from the side.',
  lineSpecs,
};

runCourse(courseSpec).then(({ shipped, dropped }) => {
  process.stderr.write(`\n=== ${courseSpec.title}: ${shipped.length} shipped, ${dropped.length} dropped ===\n`);
  for (const d of dropped) process.stderr.write(`  DROPPED: ${d.name} — ${d.droppedReason}\n`);
}).catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
