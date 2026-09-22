#!/usr/bin/env node
/**
 * scripts/courses/build-outflanking.mjs
 *
 * Outflanking: K+P vs K wins where the attacking king's best-play route
 * genuinely goes around the defending king (at least two files off the
 * pawn's own file) rather than confronting it head-on. Verified by
 * propose-outflanking.mjs's post-hoc detector; triangulation-driven
 * wins are excluded (they're that course's material, not this one's).
 */

import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const techniqueSummary = "When the direct route is blocked, take your king around the side to seize a key square and clear the pawn’s path.";

await buildFromReport({
  reportSlug: 'outflanking',
  expectedResult: 'win',
  courseSpec: {
    id: 'outflanking',
    trackId: 'pawn-endgame-foundations',
    title: 'Outflanking',
    description: 'When the defending king holds the front door, go around the side instead.',
  },
  techniqueSummary: () => techniqueSummary,
  maxPlies: 30,
});
