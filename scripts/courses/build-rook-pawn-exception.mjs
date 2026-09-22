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

const techniqueSummary = "Use the defending king’s access to the corner to decide whether the rook pawn can promote or must draw.";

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
