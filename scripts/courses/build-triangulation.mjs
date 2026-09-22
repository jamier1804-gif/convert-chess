#!/usr/bin/env node
/**
 * scripts/courses/build-triangulation.mjs
 *
 * Triangulation: K+P vs K wins whose actual best-play line requires the
 * attacking king to revisit an earlier square (burning a tempo to pass
 * the move to the opponent). Every line here was verified to need this
 * — see propose-triangulation.mjs's post-hoc detector.
 */

import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const techniqueSummary = "Use a three-move king manoeuvre to lose a tempo, force the defender aside and reach the winning square.";

await buildFromReport({
  reportSlug: 'triangulation',
  expectedResult: 'win',
  courseSpec: {
    id: 'triangulation',
    trackId: 'pawn-endgame-foundations',
    title: 'Triangulation',
    description: 'When the direct approach draws, losing a tempo on purpose is what wins.',
  },
  techniqueSummary: () => techniqueSummary,
  maxPlies: 30,
});
