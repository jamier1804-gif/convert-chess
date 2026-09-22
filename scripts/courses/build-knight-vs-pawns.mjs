#!/usr/bin/env node
/**
 * scripts/courses/build-knight-vs-pawns.mjs
 *
 * Knight vs Pawns: K+N vs K+P, whether the knight can catch or
 * blockade a lone passed pawn. Ships three outcomes from
 * propose-knight-vs-pawns.mjs: the knight holds (draw), the knight
 * wins the pawn outright (win), and the pawn queens despite the
 * knight's best efforts (win, roles flipped — see that script's
 * comment for why "loss" isn't searched directly).
 */

import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const techniqueSummary = "Calculate the knight’s route to catch the passed pawn — or recognize when the pawn is already unstoppable.";

await buildFromReport({
  sources: [
    { reportSlug: 'knight-vs-pawns-draw', expectedResult: 'draw', idPrefix: 'holds-' },
    { reportSlug: 'knight-vs-pawns-win', expectedResult: 'win', idPrefix: 'wins-' },
    { reportSlug: 'knight-vs-pawns-fails', expectedResult: 'win', idPrefix: 'fails-' },
  ],
  courseSpec: {
    id: 'knight-vs-pawns',
    trackId: 'minor-piece-endgames',
    title: 'Knight vs Pawns',
    description: 'When a lone knight can stop a passed pawn — and the rook-pawn cases where it can\'t.',
  },
  techniqueSummary: () => techniqueSummary,
  maxPlies: 20,
});
