#!/usr/bin/env node
/**
 * scripts/courses/build-rook-vs-knight.mjs
 *
 * Rook vs Knight: K+R vs K+N. Ships both outcomes from
 * propose-rook-vs-knight.mjs — the knight held close to its king
 * (draw) vs separated from it (win).
 */

import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const techniqueSummary = 'Rook vs knight: a draw as long as the knight stays close to its own king — losable the moment it doesn\'t.';

await buildFromReport({
  sources: [
    { reportSlug: 'rook-vs-knight-draw', expectedResult: 'draw', idPrefix: 'draw-' },
    { reportSlug: 'rook-vs-knight-win', expectedResult: 'win', idPrefix: 'win-' },
  ],
  courseSpec: {
    id: 'rook-vs-knight',
    trackId: 'queen-and-fortress-endgames',
    title: 'Rook vs Knight',
    description: 'A draw when the knight stays close to its king — a loss the moment it gets cut off.',
  },
  techniqueSummary: () => techniqueSummary,
  maxPlies: 24,
});
