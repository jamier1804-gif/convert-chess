#!/usr/bin/env node
/**
 * scripts/courses/build-bishop-vs-pawns.mjs
 *
 * Bishop vs Pawns: K+B vs K+P, whether the bishop can stop a lone
 * passed pawn — including the wrong-coloured-bishop failure case.
 */

import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const techniqueSummary = "Judge whether the bishop can reach the pawn’s path or promotion square before the pawn breaks through.";

// No 'bishop-vs-pawns-win' source: 0 candidates found. Makes structural
// sense — a bishop capturing the pawn leaves K+B vs K, insufficient
// mating material (automatic draw), so a genuine White win here would
// need an actual mate net delivered WHILE the pawn still exists; the
// searched geometry (focused on stopping/catching the pawn) never
// produced one. Not a search bug, just this material combination being
// structurally hostile to a "the bishop wins outright" demonstration.
await buildFromReport({
  sources: [
    { reportSlug: 'bishop-vs-pawns-draw', expectedResult: 'draw', idPrefix: 'holds-' },
    { reportSlug: 'bishop-vs-pawns-fails', expectedResult: 'win', idPrefix: 'fails-' },
  ],
  courseSpec: {
    id: 'bishop-vs-pawns',
    trackId: 'minor-piece-endgames',
    title: 'Bishop vs Pawns',
    description: 'When a lone bishop can stop a passed pawn — and when the wrong colour means it never could.',
  },
  techniqueSummary: () => techniqueSummary,
  maxPlies: 20,
});
