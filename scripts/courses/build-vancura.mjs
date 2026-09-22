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
 * Line count is NOT hand-capped — ships every candidate
 * propose-vancura.mjs's search accepted as genuinely distinct (see
 * reports/vancura-position-lines-review.md).
 */

import { buildFromReport } from './build-from-report.mjs';

const techniqueSummary = "Attack the pawn from the side, then switch to distant checks when the rook shields it to secure the draw.";

await buildFromReport({
  reportSlug: 'vancura-position',
  expectedResult: 'draw',
  courseSpec: {
    id: 'vancura-position',
    trackId: 'rook-endgames',
    title: 'The Vancura Defense',
    description: 'Drawing a rook-pawn-down endgame by attacking the pawn from the side.',
  },
  techniqueSummary: () => techniqueSummary,
});
