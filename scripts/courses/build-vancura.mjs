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

// Every accepted candidate from the line-planning search (see
// scripts/courses/propose-vancura.mjs and
// scripts/courses/reports/vancura-position-lines-review.md) had the
// attacking rook already forced in front of the pawn to shield it — that
// turns out to be structural, not a search artifact: with the attacking
// rook still free to cut the defending king off instead, the position is
// very often already lost for the defender rather than a genuine Vancura
// draw. So every line below shares that "already shielding" shape by
// necessity; the variety is in which file/rank the pawn is on.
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
      'The baseline Vancura setup: an e-pawn on the 6th, attacking rook already forced to shield it from the ' +
      'side, defending king tucked in the near corner.',
    startFen: '8/4r3/1R2p3/4k3/8/8/8/7K w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 16,
  },
  {
    id: 'pawn-on-seventh',
    name: 'Pawn on the Seventh',
    techniqueSummary:
      'The pawn is one step from queening and the attacking rook is already shielding it from your side-attack — ' +
      'it doesn\'t matter how close the pawn is. The distance checks hold just as well as they would three moves ' +
      'earlier.',
    distinctnessNote:
      'Same e-file idea, but starting with the pawn already on the 7th rank instead of the 6th — confirms the ' +
      'defense doesn\'t depend on catching the pawn early.',
    startFen: '4r3/1R2p3/4k3/8/8/8/8/7K w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 16,
  },
  {
    id: 'd-file-vancura',
    name: 'D-File Vancura',
    techniqueSummary: 'Same idea, one file over: the pawn is on d6 instead of e6. The side-attack and distance-checks hold exactly the same way.',
    distinctnessNote: 'A d-file version — verifies the technique isn\'t an e-file quirk.',
    startFen: '8/3r4/3p4/3k4/6R1/8/8/K7 w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 16,
  },
  {
    id: 'c-file-early',
    name: 'C-File, Pawn on the Fifth',
    techniqueSummary: 'The pawn hasn\'t reached the 6th rank yet, but the attacking rook has already had to commit to shielding it. The defense holds just as early as it does late.',
    distinctnessNote: 'A c-file pawn still on the 5th rank (earlier than every other line) — shows the technique holding before the pawn is fully advanced.',
    startFen: '8/8/2r5/2p5/2k5/6R1/8/K7 w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 16,
  },
  {
    id: 'f-file-vancura',
    name: 'F-File Vancura',
    techniqueSummary: 'The same defense on the kingside instead of the queenside — the barrier rank and distance checks don\'t care which side of the board they\'re on.',
    distinctnessNote: 'An f-file pawn with the defending king in the opposite corner from every queenside line — checks the technique mirrors cleanly.',
    startFen: '8/5r2/5p2/5k2/1R6/8/8/7K w - - 0 1',
    expectedResult: 'draw',
    maxPlies: 16,
  },
  {
    id: 'b-file-vancura',
    name: 'B-File, Pawn on the Seventh',
    techniqueSummary: 'A b-file pawn one step from queening, attacking rook already shielding. The defense holds right up against the edge of the board.',
    distinctnessNote: 'A b-file pawn on the 7th — the file closest to a true rook pawn where Vancura still applies (a-file itself is the excluded exception).',
    startFen: '1r6/1p4R1/1k6/8/8/8/8/K7 w - - 0 1',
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
