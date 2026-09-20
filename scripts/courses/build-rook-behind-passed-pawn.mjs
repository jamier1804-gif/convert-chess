#!/usr/bin/env node
/**
 * scripts/courses/build-rook-behind-passed-pawn.mjs
 *
 * Rook Behind the Passed Pawn: the general principle (Tarrasch's rule)
 * that a rook belongs behind a passed pawn — behind your OWN pawn it
 * supports the advance every step of the way, and the lone defending
 * rook in front can't hold the file. White is the side with the pawn
 * and the rook behind it here, and expectedResult is always White's
 * outcome (a genuine win in every line).
 *
 * Line count is NOT hand-capped — ships every candidate
 * propose-rook-behind-passed-pawn.mjs's search accepted as genuinely
 * distinct (see reports/rook-behind-the-passed-pawn-lines-review.md),
 * plus two hand-verified lines against a defending ROOK: every one of
 * the search's 20 accepted candidates ended up being against a bare
 * king (its own defStyle='rook' candidates apparently resolved to
 * draws or got out-competed within the accepted-20 cap), so these two
 * are the only demonstrations of the technique holding even when the
 * defender has a rook to fight back with.
 */

import { buildFromReport } from './build-from-report.mjs';

const techniqueSummary =
  'Your rook sits behind your own passed pawn, not in front of it or beside it. Every step the pawn takes, the ' +
  'rook is already covering the square behind — a defending rook has nowhere useful to check from, and a lone ' +
  'king can\'t stop a pawn with a rook shielding it from behind.';

const extraLines = [
  {
    id: 'escort-to-promotion',
    name: 'Escort to Promotion, vs a Defending Rook',
    techniqueSummary,
    distinctnessNote:
      'Pawn already on the 6th with the rook right behind it, against a defending ROOK (not a bare king) trying ' +
      'to check from the side — the search\'s accepted set turned out to be entirely bare-king positions, so ' +
      'this is the only line showing the technique against real resistance.',
    startFen: '8/1P6/1R6/2k5/8/8/8/K6r w - - 0 1',
  },
  {
    id: 'outrunning-the-cutoff',
    name: 'Outrunning the Cutoff, vs a Defending Rook',
    techniqueSummary,
    distinctnessNote:
      'A less-advanced pawn (4th rank) with a defending ROOK cutting the king off along the a-file rather than ' +
      'blockading — the second (and only other) defending-rook demonstration in this course.',
    startFen: 'r7/8/8/3P4/8/8/3R4/k5K1 w - - 0 1',
  },
];

await buildFromReport({
  reportSlug: 'rook-behind-the-passed-pawn',
  expectedResult: 'win',
  courseSpec: {
    id: 'rook-behind-the-passed-pawn',
    trackId: 'rook-endgames',
    title: 'Rook Behind the Passed Pawn',
    description: 'Why the rook belongs behind a passed pawn — for either side — and what goes wrong when it doesn\'t.',
  },
  techniqueSummary: () => techniqueSummary,
  extraLines,
});
