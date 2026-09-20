#!/usr/bin/env node
/**
 * scripts/courses/build-rook-behind-passed-pawn.mjs
 *
 * Rook Behind the Passed Pawn: the general principle (Tarrasch's rule)
 * that a rook belongs behind a passed pawn — behind your OWN pawn it
 * supports the advance every step of the way, and the lone defending
 * rook in front can't hold the file. White is the side with the pawn
 * and the rook behind it here, and expectedResult is always White's
 * outcome (a genuine win in both lines below).
 *
 * Uses the checkpoint-free generic pipeline (no pawnFile given) — this
 * is a general principle, not Lucena's specific cut-off/bridge vocabulary.
 */

import { runCourse } from './generate-course.mjs';

const lineSpecs = [
  {
    id: 'escort-to-promotion',
    name: 'Escort to Promotion',
    techniqueSummary:
      'Your rook sits behind your own passed pawn, not in front of it or beside it. Every step the pawn takes, ' +
      'the rook is already covering the square behind — the defending rook has nowhere useful to check from, and ' +
      'the lone king can\'t stop a pawn with a rook shielding it from behind.',
    distinctnessNote:
      'The baseline setup: pawn on the 6th with the rook right behind it on the same file, defending king close ' +
      'by trying to interfere and a defending rook far away trying to check from the side.',
    startFen: '8/8/1P6/1R6/8/2k5/8/K6r w - - 0 1',
    expectedResult: 'win',
    maxPlies: 16,
  },
  {
    id: 'outrunning-the-cutoff',
    name: 'Outrunning the Cutoff',
    techniqueSummary:
      'The defending rook tries to cut your king off from the queenside instead of blockading the pawn directly. ' +
      'It doesn\'t matter — your rook behind the pawn keeps shepherding it forward, and the cutoff never actually ' +
      'stops the pawn from queening.',
    distinctnessNote:
      'A less-advanced pawn (4th rank) with the defending rook cutting the king off along the a-file rather than ' +
      'blockading — shows the technique holds even earlier in the pawn\'s journey.',
    startFen: 'r7/8/8/3P4/8/8/3R4/k5K1 w - - 0 1',
    expectedResult: 'win',
    maxPlies: 16,
  },
];

const courseSpec = {
  id: 'rook-behind-the-passed-pawn',
  trackId: 'rook-endgames',
  title: 'Rook Behind the Passed Pawn',
  description: 'Why the rook belongs behind a passed pawn — for either side — and what goes wrong when it doesn\'t.',
  lineSpecs,
};

runCourse(courseSpec).then(({ shipped, dropped }) => {
  process.stderr.write(`\n=== ${courseSpec.title}: ${shipped.length} shipped, ${dropped.length} dropped ===\n`);
  for (const d of dropped) process.stderr.write(`  DROPPED: ${d.name} — ${d.droppedReason}\n`);
}).catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
