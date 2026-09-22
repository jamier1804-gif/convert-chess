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
 * Line count is NOT hand-capped — ships every candidate
 * propose-short-side-defense.mjs's search accepted as genuinely
 * distinct (see reports/short-side-defense-lines-review.md).
 */

import { buildFromReport } from './build-from-report.mjs';

const techniqueSummary = "Check from the short side, where the attacking king has no shelter, to force a drawn rook ending.";

await buildFromReport({
  reportSlug: 'short-side-defense',
  expectedResult: 'draw',
  courseSpec: {
    id: 'short-side-defense',
    trackId: 'rook-endgames',
    title: 'Short-Side Defense',
    description: 'Defending rook endgames by giving checks from the short side.',
  },
  techniqueSummary: () => techniqueSummary,
});
