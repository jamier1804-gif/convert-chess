#!/usr/bin/env node
/**
 * scripts/courses/build-queen-vs-pawn-7th.mjs
 *
 * Queen vs Pawn on the 7th: central/knight-file pawns always lose;
 * rook-pawn and bishop-pawn cases can draw via stalemate tricks with
 * the right king placement — the contrast this course is built around.
 * Ships the search's win/draw candidates (mostly rook-pawn draws) plus
 * two hand-verified bishop-pawn draws the search's narrower sweep
 * missed (the bishop-pawn drawing zone needs a more specific defending-
 * king square than the rook-pawn one does).
 */

import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const techniqueSummary = "Use checks to bring your king closer and stop the pawn, while spotting the rook- and bishop-pawn drawing traps.";

const extraLines = [
  {
    id: 'bishop-pawn-draw-1',
    name: 'Bishop-Pawn Draw (Queen on the Long Diagonal)',
    techniqueSummary,
    distinctnessNote: 'A b-file (bishop) pawn with the defending king on a1 — the drawing zone exists here too, not just for rook pawns, but needs this specific king square.',
    startFen: 'Q3K3/8/8/8/8/8/kp6/8 w - - 0 1',
    expectedResult: 'draw',
  },
  {
    id: 'bishop-pawn-draw-2',
    name: 'Bishop-Pawn Draw, Central Attacking King',
    techniqueSummary,
    distinctnessNote: 'Same bishop-pawn drawing setup with the attacking king centralised instead of in the corner — confirms the draw doesn\'t depend on the attacking king\'s exact square once it\'s too far to help.',
    startFen: '8/8/8/4K2Q/8/8/1p6/k7 w - - 0 1',
    expectedResult: 'draw',
  },
];

await buildFromReport({
  sources: [
    { reportSlug: 'queen-vs-pawn-7th-win', expectedResult: 'win', idPrefix: 'win-' },
    { reportSlug: 'queen-vs-pawn-7th-draw', expectedResult: 'draw', idPrefix: 'draw-' },
  ],
  courseSpec: {
    id: 'queen-vs-pawn-7th',
    trackId: 'queen-and-fortress-endgames',
    title: 'Queen vs Pawn on the 7th',
    description: 'Usually a forced win — except the rook-pawn and bishop-pawn cases that can draw.',
  },
  techniqueSummary: () => techniqueSummary,
  maxPlies: 30,
  extraLines,
});
