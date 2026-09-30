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
import { generateTriangulationCoachText } from './lib/triangulationCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend('local');
// Confirmed empirically: switching to 'remote' (real per-move dtz) produced
// byte-identical line lengths to 'local' (WDL-only, dtz always null) for
// every one of this course's 20 lines. Syzygy dtz measures distance to the
// next 50-move-rule zeroing event, not distance to promotion, so it doesn't
// actually shorten a long king march the way it might seem to — see the
// note in mainline.mjs's buildGenericLine. 'local' is faster and has no
// network dependency, with no quality cost here.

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
  // Was 30 — too tight and silently truncated 10 of 20 lines before ever
  // reaching promotion (caught 2026-09-30: buildGenericLine now throws
  // rather than ship an incomplete 'win' line, see mainline.mjs). 70 is a
  // verified-sufficient ceiling for every line in this course's report;
  // anything still failing at this bound would be a real bug worth seeing
  // fail loudly rather than raising further.
  maxPlies: 70,
});

// runCourse (inside buildFromReport) writes static/courses/triangulation.json
// itself and doesn't hand the JSON back, so re-read it here to layer the
// checkpoint/phase machinery and coachText on top — keeps a from-scratch
// regeneration from silently dropping planCheckpoints/checkpointId, or
// leaving the base pipeline's (usually skipped, since no API key runs in
// this environment) coachText attempt in place, the way a plain re-run
// otherwise would.
const outPath = 'static/courses/triangulation.json';
const course = JSON.parse(readFileSync(outPath, 'utf8'));
applyTriangulationPedagogy(course);
generateTriangulationCoachText(course, course.lines.map((line) => line.id));
writeFileSync(outPath, `${stringifyAsciiJson(course)}\n`);
