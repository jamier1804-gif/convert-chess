#!/usr/bin/env node
/**
 * scripts/courses/build-cutting-off-the-king.mjs
 *
 * Cutting Off the King: the general technique of using the rook to wall
 * the enemy king off a file or a rank, away from the action, while your
 * own king and pawn do the work. Distinct from Lucena's own use of a
 * cutoff (which is specifically about denying the defending king the
 * queening square in a rook-and-pawn-vs-rook ending) — this course shows
 * the same idea applied more generally, against both a bare king and a
 * defending rook.
 *
 * Line count is NOT hand-capped — ships every candidate
 * propose-cutting-off-the-king.mjs's search accepted as genuinely
 * distinct (see reports/cutting-off-the-king-lines-review.md).
 */

import { buildFromReport } from './build-from-report.mjs';

const techniqueSummary =
  'Your rook holds a file or a rank between the enemy king and your pawn — it can never cross to help or ' +
  'blockade. With the enemy king shut out, your own king and rook escort the pawn home, whether or not the ' +
  'defender has a rook of their own to fight back with.';

await buildFromReport({
  reportSlug: 'cutting-off-the-king',
  expectedResult: 'win',
  courseSpec: {
    id: 'cutting-off-the-king',
    trackId: 'rook-endgames',
    title: 'Cutting Off the King',
    description: 'Using the rook to wall the enemy king off a file or rank, away from the action.',
  },
  techniqueSummary: () => techniqueSummary,
});
