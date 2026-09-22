#!/usr/bin/env node
/**
 * scripts/courses/build-rook-vs-bishop.mjs
 *
 * Rook vs Bishop: K+R vs K+B. Ships both outcomes from
 * propose-rook-vs-bishop.mjs — the bishop holding a draw vs the
 * defending king falling into the wrong-corner mating trap.
 */

import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const techniqueSummary = "Keep the defending king in the safe corner and the bishop close — or learn how the wrong corner loses.";

await buildFromReport({
  sources: [
    { reportSlug: 'rook-vs-bishop-draw', expectedResult: 'draw', idPrefix: 'draw-' },
    { reportSlug: 'rook-vs-bishop-win', expectedResult: 'win', idPrefix: 'win-' },
  ],
  courseSpec: {
    id: 'rook-vs-bishop',
    trackId: 'queen-and-fortress-endgames',
    title: 'Rook vs Bishop',
    description: 'The defensive draw the bishop usually holds — and the wrong-corner trap that loses it.',
  },
  techniqueSummary: () => techniqueSummary,
  maxPlies: 24,
});
