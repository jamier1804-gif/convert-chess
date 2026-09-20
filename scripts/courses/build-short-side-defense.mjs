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
  {
    id: 'c-file-short-side',
    name: 'C-File, Kingside Confinement',
    techniqueSummary: 'A c-pawn instead of a central one, defending pieces confined to the kingside just the same. The same barrier holds.',
    distinctnessNote: 'A c-file pawn — checks the technique isn\'t specific to the e-file setups already shown.',
    startFen: '6K1/8/2k5/2p5/8/8/8/r6R w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 16,
  },
  {
    id: 'd-file-short-side',
    name: 'D-File, Kingside Confinement',
    techniqueSummary: 'A d-pawn version of the same defense — one more central file, same result.',
    distinctnessNote: 'A d-file pawn with the defending rook starting on g1 instead of h-file — a different rook square from the other lines.',
    startFen: '6K1/8/3k4/3p4/8/8/8/r5R1 w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 16,
  },
  {
    id: 'f-file-short-side',
    name: 'F-File, Deeper Cutoff',
    techniqueSummary: 'The attacking rook cuts off two ranks further back than the other lines — doesn\'t matter, the short-side checks still hold once the pawn gets moving.',
    distinctnessNote: 'An f-file pawn with the attacking rook cutting off at rank 2 instead of rank 1 — a deeper cutoff than every other line.',
    startFen: '7K/8/5k2/5p2/8/8/r6R/8 w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 16,
  },
  {
    id: 'queenside-confinement',
    name: 'Queenside Confinement',
    techniqueSummary: 'The mirror image — this time the defending king and rook are confined to the QUEENSIDE (the short side is the other way), with the attacking rook cutting off on the h-file instead of the a-file.',
    distinctnessNote: 'The defending side is confined to the queenside instead of the kingside — every other line has the short side on the kingside, this checks it works either way.',
    startFen: 'K7/8/4k3/4p3/8/1R5r/8/8 w - - 0 1',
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
