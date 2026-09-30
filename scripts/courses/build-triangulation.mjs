#!/usr/bin/env node
/**
 * scripts/courses/build-triangulation.mjs
 *
 * Triangulation: K+P vs K wins whose actual best-play line requires the
 * attacking king to revisit an earlier square (burning a tempo to pass
 * the move to the opponent). Every line here was verified to need this
 * — see propose-triangulation.mjs's post-hoc detector.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';
import { applyTriangulationPedagogy } from './lib/triangulationPedagogy.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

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

// runCourse (inside buildFromReport) writes static/courses/triangulation.json
// itself and doesn't hand the JSON back, so re-read it here to layer the
// checkpoint/phase machinery on top — keeps regeneration from silently
// dropping planCheckpoints/checkpointId the way a plain re-run otherwise
// would. Note: this intentionally does NOT re-run rewrite-triangulation.mjs
// (the hand-written coachText patch) — run that separately, in order, when
// regenerating from scratch.
const outPath = 'static/courses/triangulation.json';
const course = JSON.parse(readFileSync(outPath, 'utf8'));
applyTriangulationPedagogy(course);
writeFileSync(outPath, `${stringifyAsciiJson(course)}\n`);
