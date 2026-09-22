#!/usr/bin/env node
/**
 * scripts/courses/build-wrong-bishop.mjs
 *
 * The Wrong-Coloured Bishop: K+B+P vs K with a rook pawn. Ships both
 * outcomes (wrong-coloured bishop = draw once the king reaches the
 * corner; right-coloured = win) from propose-wrong-bishop.mjs.
 */

import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const techniqueSummary = "Check whether the bishop controls the rook pawn’s promotion square; the wrong-coloured bishop cannot force the king out.";

await buildFromReport({
  sources: [
    { reportSlug: 'wrong-bishop-draw', expectedResult: 'draw', idPrefix: 'draw-' },
    { reportSlug: 'wrong-bishop-win', expectedResult: 'win', idPrefix: 'win-' },
  ],
  courseSpec: {
    id: 'wrong-bishop',
    trackId: 'minor-piece-endgames',
    title: 'The Wrong-Coloured Bishop',
    description: 'A rook pawn and a bishop that can never control the queening square is just a draw.',
  },
  techniqueSummary: () => techniqueSummary,
  maxPlies: 20,
});
