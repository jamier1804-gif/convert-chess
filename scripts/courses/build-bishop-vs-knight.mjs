#!/usr/bin/env node
/**
 * scripts/courses/build-bishop-vs-knight.mjs
 *
 * Bishop vs Knight: mostly positional judgement, not a forced
 * technique, so this only ships the geometries where
 * propose-bishop-vs-knight.mjs found the piece TYPE itself flips the
 * tablebase result — that's the only genuinely verifiable claim
 * available on this topic. Expect this course to be thin; that's
 * reported, not padded around.
 */

import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const techniqueSummary = "Compare the same pawn structure with a bishop or knight to see when the minor piece alone changes the result.";

await buildFromReport({
  reportSlug: 'bishop-vs-knight',
  expectedResult: 'win',
  courseSpec: {
    id: 'bishop-vs-knight',
    trackId: 'minor-piece-endgames',
    title: 'Bishop vs Knight',
    description: 'Compare matched pawn endings to see when a bishop or knight changes the result — and when an exposed piece simply gets captured.',
  },
  techniqueSummary: () => techniqueSummary,
  maxPlies: 20,
});
