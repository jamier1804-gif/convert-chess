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

const techniqueSummary =
  'Rook vs rook and pawn, pawn not a rook pawn. Attack the pawn from the side rank instead of blockading in ' +
  'front of it — the attacking king can never both defend the pawn and escort it, and once the attacking rook ' +
  'has to step in front to shield the pawn from your side-attack, you start checking it from a distance, ' +
  'forever.';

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
