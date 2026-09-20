#!/usr/bin/env node
/**
 * scripts/courses/build-stalemate-perpetual.mjs
 *
 * Stalemate and Perpetual Resources: K+R vs K+Q, White (the rook side)
 * defending a genuine draw despite hopeless material — perpetual check
 * or a fortress the queen can't break, from
 * propose-stalemate-perpetual.mjs.
 */

import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const techniqueSummary = 'Rook vs queen: hopeless material, held by trading down to bare kings, an unbreakable checking fortress, or outright stalemate.';

await buildFromReport({
  reportSlug: 'stalemate-perpetual',
  expectedResult: 'draw',
  courseSpec: {
    id: 'stalemate-perpetual',
    trackId: 'queen-and-fortress-endgames',
    title: 'Stalemate and Perpetual Resources',
    description: 'When hopeless material still draws — real perpetual-check and fortress resources.',
  },
  techniqueSummary: () => techniqueSummary,
  maxPlies: 20,
});
