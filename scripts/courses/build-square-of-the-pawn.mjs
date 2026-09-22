#!/usr/bin/env node
/**
 * scripts/courses/build-square-of-the-pawn.mjs
 *
 * The Square of the Pawn: a lone passed pawn racing the defending king,
 * with the attacking king too far away to matter. Ships both the win
 * candidates (king outside the square) and draw candidates (king
 * catches it) from propose-square-of-the-pawn.mjs.
 */

import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const techniqueSummary = "Visualize the pawn’s square to decide instantly whether the defending king can catch it before promotion.";

await buildFromReport({
  sources: [
    { reportSlug: 'square-of-the-pawn-win', expectedResult: 'win', idPrefix: 'win-' },
    { reportSlug: 'square-of-the-pawn-draw', expectedResult: 'draw', idPrefix: 'draw-' },
  ],
  courseSpec: {
    id: 'square-of-the-pawn',
    trackId: 'pawn-endgame-foundations',
    title: 'The Square of the Pawn',
    description: 'Whether the defending king can catch a running pawn — without calculating every move.',
  },
  techniqueSummary: () => techniqueSummary,
  maxPlies: 16,
});
