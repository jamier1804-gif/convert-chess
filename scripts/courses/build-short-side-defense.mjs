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

const techniqueSummary =
  'The defending king is stuck on the short side of the board, away from the pawn, with the attacking rook ' +
  'cutting it off from crossing back. Instead of trying to get back, the defending rook checks from that same ' +
  'short side — there\'s too little room over there for the attacking king to hide, so it eventually has to ' +
  'block with its own rook, trading into a drawn king-and-pawn ending or losing the pawn outright.';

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
