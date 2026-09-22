#!/usr/bin/env node
/**
 * scripts/courses/build-opposition-key-squares.mjs
 *
 * Opposition and Key Squares: K+P vs K, whether the attacking king can
 * reach a key square with the right side to move decides win vs draw.
 * Ships both the win-candidates and draw-candidates (missed the key
 * square / wrong side to move) from propose-opposition-key-squares.mjs
 * as one course, since seeing both outcomes side by side IS the lesson.
 *
 * No coach text yet (added separately, by hand, once the position set
 * is confirmed) — techniqueSummary here is a plain factual label, not
 * an explanation of the rule.
 */

import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const techniqueSummary = "Use opposition and key squares to force promotion — or recognize when the defender can hold the draw.";

await buildFromReport({
  sources: [
    { reportSlug: 'opposition-key-squares-win', expectedResult: 'win', idPrefix: 'win-' },
    { reportSlug: 'opposition-key-squares-draw', expectedResult: 'draw', idPrefix: 'draw-' },
  ],
  courseSpec: {
    id: 'opposition-key-squares',
    trackId: 'pawn-endgame-foundations',
    title: 'Opposition and Key Squares',
    description: 'The foundation of every pawn ending: reaching the right square with the right side to move.',
  },
  techniqueSummary: () => techniqueSummary,
  maxPlies: 20,
});
