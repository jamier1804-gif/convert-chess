#!/usr/bin/env node
/**
 * scripts/courses/build-minor-piece-pawn-vs-minor.mjs
 *
 * Minor Piece and Pawn vs Minor Piece: same piece type both sides
 * (K+N+P vs K+N, K+B+P vs K+B same colour) — when the extra pawn wins
 * vs when the weaker side's blockade holds.
 */

import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const techniqueSummary = "Find whether the extra pawn can break the blockade, or whether the matching minor pieces hold the draw.";

await buildFromReport({
  sources: [
    { reportSlug: 'minor-pawn-vs-minor-knight-win', expectedResult: 'win', idPrefix: 'knight-win-' },
    { reportSlug: 'minor-pawn-vs-minor-knight-draw', expectedResult: 'draw', idPrefix: 'knight-draw-' },
    { reportSlug: 'minor-pawn-vs-minor-bishop-win', expectedResult: 'win', idPrefix: 'bishop-win-' },
    { reportSlug: 'minor-pawn-vs-minor-bishop-draw', expectedResult: 'draw', idPrefix: 'bishop-draw-' },
  ],
  courseSpec: {
    id: 'minor-piece-pawn-vs-minor',
    trackId: 'minor-piece-endgames',
    title: 'Minor Piece and Pawn vs Minor Piece',
    description: 'Same-piece endings up one pawn: when the extra pawn converts, and when a blockade holds the draw.',
  },
  techniqueSummary: () => techniqueSummary,
  maxPlies: 24,
});
