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
 * Line count is NOT hand-capped — every candidate the line-planning
 * search (propose-philidor.mjs) accepted as genuinely distinct (see
 * reports/philidor-position-lines-review.md) ships as its own line,
 * plus two hand-verified lines the search's b..g-file space didn't
 * cover: the baseline (rook already on the 3rd at a typical pawn rank,
 * not the search's rank-6-critical-only "already on 3rd" cases) and the
 * a-file rook-pawn exception.
 */

import { buildFromReport } from './build-from-report.mjs';

const techniqueSummary =
  'Rook vs rook and pawn, defending king reaches the queening square in time. Keep the rook patrolling the 3rd ' +
  'rank — the attacking king can\'t cross it. Once the pawn is forced past the 3rd rank, drop the rook back to ' +
  'check from behind instead: the attacking king can never escape the checks without giving up the pawn.';

const extraLines = [
  {
    id: 'third-rank-defense',
    name: 'Third Rank Defense',
    techniqueSummary,
    distinctnessNote:
      'The baseline Philidor setup: a central pawn on the 5th, defending king already on the queening square, ' +
      'defending rook already free on the 3rd rank from the start (not scrambling there, and not yet at the ' +
      'rank-6 critical moment) — a configuration the file-limited search space didn\'t produce.',
    startFen: '7r/8/4k3/4p3/8/R7/8/4K3 w - - 0 1',
  },
  {
    id: 'rook-pawn-corner',
    name: 'Rook-Pawn Corner',
    techniqueSummary,
    distinctnessNote:
      'A rook-pawn (a-file) version of the Philidor defense — the search space excluded a/h files by design, so ' +
      'this is the only line confirming the technique still holds right in the corner.',
    startFen: '7r/8/k7/p7/8/1R6/8/K7 w - - 0 1',
  },
];

await buildFromReport({
  reportSlug: 'philidor-position',
  expectedResult: 'draw',
  courseSpec: {
    id: 'philidor-position',
    trackId: 'rook-endgames',
    title: 'The Philidor Position',
    description: 'The key drawing technique when the defending king reaches the queening square in time.',
  },
  techniqueSummary: () => techniqueSummary,
  extraLines,
});
