#!/usr/bin/env node
/**
 * scripts/courses/build-rook-pawn-exception.mjs
 *
 * The Rook Pawn Exception: K+P vs K with an a-file pawn, where the
 * defending king reaching the corner area draws even in relationships
 * that would win with a central pawn. Ships both outcomes.
 */

import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const techniqueSummary = 'King and pawn vs king with a rook pawn: the corner changes everything.';

await buildFromReport({
  sources: [
    { reportSlug: 'rook-pawn-exception-draw', expectedResult: 'draw', idPrefix: 'draw-' },
    { reportSlug: 'rook-pawn-exception-win', expectedResult: 'win', idPrefix: 'win-' },
  ],
  courseSpec: {
    id: 'rook-pawn-exception',
    trackId: 'pawn-endgame-foundations',
    title: 'The Rook Pawn Exception',
    description: 'Why a rook pawn breaks the normal opposition and key-square rules.',
  },
  techniqueSummary: () => techniqueSummary,
  maxPlies: 20,
});
