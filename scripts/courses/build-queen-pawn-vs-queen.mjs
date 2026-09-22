#!/usr/bin/env node
/**
 * scripts/courses/build-queen-pawn-vs-queen.mjs
 *
 * Queen and Pawn vs Queen: K+Q+P vs K+Q. Ships both outcomes from
 * propose-queen-pawn-vs-queen.mjs.
 */

import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const techniqueSummary = "Before trading queens, calculate the pawn ending to see whether the extra pawn really wins or only draws.";

await buildFromReport({
  sources: [
    { reportSlug: 'queen-pawn-vs-queen-draw', expectedResult: 'draw', idPrefix: 'draw-' },
    { reportSlug: 'queen-pawn-vs-queen-win', expectedResult: 'win', idPrefix: 'win-' },
  ],
  courseSpec: {
    id: 'queen-pawn-vs-queen',
    trackId: 'queen-and-fortress-endgames',
    title: 'Queen and Pawn vs Queen',
    description: 'Why an extra pawn with queens still on often isn\'t enough to win.',
  },
  techniqueSummary: () => techniqueSummary,
  maxPlies: 30,
});
