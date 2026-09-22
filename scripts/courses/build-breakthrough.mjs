#!/usr/bin/env node
/**
 * scripts/courses/build-breakthrough.mjs
 *
 * Breakthrough: minimal 2-vs-1 pawn-majority sacrifices (two connected
 * pawns vs one blocker) that force a passed pawn through. Every line
 * verified to require a real sacrifice, with kings confirmed irrelevant
 * to the result (see propose-breakthrough.mjs).
 */

import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const techniqueSummary = "Open a path through the blockade by sacrificing one pawn so the other can run to promotion.";

await buildFromReport({
  reportSlug: 'breakthrough',
  expectedResult: 'win',
  courseSpec: {
    id: 'breakthrough',
    trackId: 'pawn-endgame-foundations',
    title: 'Breakthrough',
    description: 'Forcing a passed pawn through a blockade by giving up material on purpose.',
  },
  techniqueSummary: () => techniqueSummary,
  maxPlies: 14,
});
