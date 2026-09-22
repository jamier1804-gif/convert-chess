#!/usr/bin/env node
/**
 * scripts/courses/build-opposite-bishops.mjs
 *
 * Opposite-Coloured Bishops: K+B+P vs K+B, bishops on opposite colours,
 * White up one pawn (local Syzygy's 5-man cap doesn't allow the more
 * dramatic 2-pawn version). Ships both outcomes from
 * propose-opposite-bishops.mjs.
 */

import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const techniqueSummary = "Test whether the king can break the blockade, or whether opposite-coloured bishops make the extra pawn irrelevant.";

await buildFromReport({
  sources: [
    { reportSlug: 'opposite-bishops-draw', expectedResult: 'draw', idPrefix: 'draw-' },
    { reportSlug: 'opposite-bishops-win', expectedResult: 'win', idPrefix: 'win-' },
  ],
  courseSpec: {
    id: 'opposite-bishops',
    trackId: 'minor-piece-endgames',
    title: 'Opposite-Coloured Bishops',
    description: 'Why extra pawns so often fail to win when the bishops are on opposite colours.',
  },
  techniqueSummary: () => techniqueSummary,
  maxPlies: 20,
});
