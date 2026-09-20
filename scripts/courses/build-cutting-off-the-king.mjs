#!/usr/bin/env node
/**
 * scripts/courses/build-cutting-off-the-king.mjs
 *
 * Cutting Off the King: the general technique of using the rook to wall
 * the enemy king off a file or a rank, away from the action, while your
 * own king and pawn do the work. Distinct from Lucena's own use of a
 * cutoff (which is specifically about denying the defending king the
 * queening square in a rook-and-pawn-vs-rook ending) — this course shows
 * the same idea applied more generally, including a bare king with no
 * rook of its own to fight back with.
 *
 * Uses the checkpoint-free generic pipeline (no pawnFile given).
 */

import { runCourse } from './generate-course.mjs';

const lineSpecs = [
  {
    id: 'file-cutoff',
    name: 'File Cutoff',
    techniqueSummary:
      'Your rook holds a file between the enemy king and your pawn — it can never cross to help or blockade. ' +
      'With the enemy king shut out, your own king escorts the pawn home at leisure.',
    distinctnessNote:
      'A file cutoff against a bare king (no rook to fight back with) — the enemy king has nothing to do but ' +
      'watch from the wrong side of the file.',
    startFen: '8/8/8/2k5/8/3R4/3P4/4K3 w - - 0 1',
    expectedResult: 'win',
    maxPlies: 16,
  },
  {
    id: 'rank-cutoff',
    name: 'Rank Cutoff',
    techniqueSummary:
      'Same idea sideways: your rook holds a rank instead of a file, walling the enemy king off from below. It ' +
      'still can\'t reach the pawn in time, no matter which side of the board it runs to.',
    distinctnessNote:
      'A rank cutoff instead of a file cutoff — same walling-off idea, oriented the other way, against a bare king.',
    startFen: '8/8/2k5/8/1R6/8/3P4/3K4 w - - 0 1',
    expectedResult: 'win',
    maxPlies: 16,
  },
  {
    id: 'c-file-cutoff',
    name: 'C-File Cutoff',
    techniqueSummary: 'The same file-cutoff idea, one file over — confirms it isn\'t specific to the file already shown.',
    distinctnessNote: 'A c-file pawn with the enemy king cut off two files away — a different file from the baseline.',
    startFen: '8/8/8/8/4k3/2P5/2K5/2R5 w - - 0 1',
    expectedResult: 'win',
    maxPlies: 16,
  },
  {
    id: 'f-file-cutoff',
    name: 'F-File Cutoff',
    techniqueSummary: 'The cutoff on the kingside instead of the queenside — same idea, mirrored.',
    distinctnessNote: 'An f-file pawn — checks the technique mirrors cleanly to the other side of the board.',
    startFen: '8/8/8/8/7k/5P2/5K2/5R2 w - - 0 1',
    expectedResult: 'win',
    maxPlies: 16,
  },
  {
    id: 'cutoff-vs-rook',
    name: 'Cutoff Against a Defending Rook',
    techniqueSummary:
      'This time the defender has a rook of their own trying to fight back. Doesn\'t matter — the file cutoff ' +
      'still shuts the enemy king out of the game, and your own rook and king handle the defending rook and the ' +
      'promotion together.',
    distinctnessNote: 'The defending side has a rook this time, not a bare king — every other line in this course is against a bare king.',
    startFen: '5r2/8/8/8/5k2/3P4/3K4/3R4 w - - 0 1',
    expectedResult: 'win',
    maxPlies: 16,
  },
  {
    id: 'rank-cutoff-e-file',
    name: 'Rank Cutoff, E-File',
    techniqueSummary: 'A rank cutoff on a different file — confirms the sideways version of the technique isn\'t a queenside quirk either.',
    distinctnessNote: 'An e-file pawn with a rank cutoff — a different file from the baseline rank-cutoff line.',
    startFen: '8/8/3k4/8/6R1/8/4P3/4K3 w - - 0 1',
    expectedResult: 'win',
    maxPlies: 16,
  },
];

const courseSpec = {
  id: 'cutting-off-the-king',
  trackId: 'rook-endgames',
  title: 'Cutting Off the King',
  description: 'Using the rook to wall the enemy king off a file or rank, away from the action.',
  lineSpecs,
};

runCourse(courseSpec).then(({ shipped, dropped }) => {
  process.stderr.write(`\n=== ${courseSpec.title}: ${shipped.length} shipped, ${dropped.length} dropped ===\n`);
  for (const d of dropped) process.stderr.write(`  DROPPED: ${d.name} — ${d.droppedReason}\n`);
}).catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
