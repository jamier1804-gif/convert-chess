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
      'blockading — shows the technique holds even against a defending rook, not just a bare king.',
    startFen: 'r7/8/8/3P4/8/8/3R4/k5K1 w - - 0 1',
    expectedResult: 'win',
    maxPlies: 16,
  },
  {
    id: 'rook-pawn-case',
    name: 'Rook-Pawn Case',
    techniqueSummary:
      'The same idea with an a-pawn — the extreme edge case where there\'s no room to maneuver on one side at all. ' +
      'The rook behind it still shepherds it home just the same.',
    distinctnessNote: 'An a-file (rook) pawn against a bare king — verifies the principle holds even at the very edge of the board.',
    startFen: '8/8/8/8/P4k2/8/R7/6K1 w - - 0 1',
    expectedResult: 'win',
    maxPlies: 16,
  },
  {
    id: 'getting-there-first',
    name: 'Getting There First',
    techniqueSummary:
      'The rook isn\'t behind the pawn yet — it has to get there before doing anything else. Rushing the pawn ' +
      'forward first, with the rook still out of position, is the common mistake; route the rook behind it first.',
    distinctnessNote: 'The rook starts NOT yet behind the pawn (a1, same rank as the king) — shows the setup process rather than the position already in place.',
    startFen: '8/8/8/8/1k4P1/8/8/RK6 w - - 0 1',
    expectedResult: 'win',
    maxPlies: 16,
  },
  {
    id: 'f-file-case',
    name: 'F-File, Defending King Beside It',
    techniqueSummary:
      'The defending king sits right beside the pawn\'s path instead of in front of it — doesn\'t matter, the rook ' +
      'behind the pawn still walls it out of the way.',
    distinctnessNote: 'An f-file pawn with the defending king positioned to the side rather than blocking dead ahead — a different defensive try from every other line.',
    startFen: '8/8/8/8/1k3P2/8/5R2/1K6 w - - 0 1',
    expectedResult: 'win',
    maxPlies: 16,
  },
  {
    id: 'g-file-case',
    name: 'G-File Case',
    techniqueSummary: 'One more file over, defending king already close by — confirms the technique generalizes across the board, not just the files already shown.',
    distinctnessNote: 'A g-file pawn with the defending king already nearby (b5) rather than distant — a tighter race than the other lines.',
    startFen: '8/8/8/1k6/6P1/8/6R1/1K6 w - - 0 1',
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
