#!/usr/bin/env node
/**
 * scripts/courses/build-minor-piece-pawn-vs-minor.mjs
 *
 * Minor Piece and Pawn vs Minor Piece: same piece type both sides
 * (K+N+P vs K+N, K+B+P vs K+B same colour) — when the extra pawn wins
 * vs when the weaker side's blockade holds.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';
import { applyMinorPieceVsMinorPedagogy } from './lib/minorPieceVsMinorPedagogy.mjs';
import { generateMinorPieceVsMinorCoachText } from './lib/minorPieceVsMinorCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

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

// buildFromReport writes content/courses/minor-piece-pawn-vs-minor.json
// itself and doesn't hand the JSON back, so re-read it here to layer the
// checkpoint/phase machinery and patched coachText on top — keeps a full
// regeneration from silently reverting to the flat, repetitive filler this
// course shipped with before the phase-aware rewrite.
const outPath = 'content/courses/minor-piece-pawn-vs-minor.json';
const course = JSON.parse(readFileSync(outPath, 'utf8'));
applyMinorPieceVsMinorPedagogy(course);
generateMinorPieceVsMinorCoachText(course, course.lines.map((line) => line.id));
writeFileSync(outPath, `${stringifyAsciiJson(course)}\n`);
