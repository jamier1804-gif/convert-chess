#!/usr/bin/env node
/**
 * scripts/courses/prune-bishop-knight-mate.mjs
 *
 * Bishop and Knight Mate: unlike every other course rebuilt in this
 * initiative, this one's existing coachText was already found to be
 * accurate, specific, and non-templated on inspection (see
 * reports/course-audit-excluding-pawn-endgames.md: "Accurate but
 * exhausting"). The problem is purely over-generation — 12 levels,
 * 289 learner moves, mostly the identical corner-driving technique
 * repeated from 6 nearby starting king squares per bishop colour. So
 * this script does NOT rebuild lines from scratch like the other
 * courses in this initiative — it selects 8 of the original 12
 * (already tablebase-verified, screenshot-checked) and renumbers them,
 * touching no coachText or mainLine data at all.
 *
 * (Revised 2026-09-30 from an earlier 4-level cut, after user feedback
 * that 4-6 levels reads as too thin regardless of how redundant the
 * original 12 were — see [[feedback_course_rebuild_level_minimum]].)
 *
 * Selection: 4 light-squared + 4 dark-squared, ordered shortest-to-longest
 * within each colour, so the difficulty ramps twice (once per colour)
 * rather than the harder positions being sprinkled at random.
 */

import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

const path = 'content/courses/bishop-knight-mate.json';
// Read from the original 12-level corpus at HEAD, not the working tree —
// an earlier run of this same script already pruned the working-tree file
// down to 4 levels, which no longer contains the other 8 original lines.
const course = JSON.parse(execSync('git show HEAD:content/courses/bishop-knight-mate.json', { maxBuffer: 1024 * 1024 * 50 }).toString());

const KEEP_IDS = [
  'light-squared-bishop-king-h1',
  'light-squared-bishop-king-g3',
  'light-squared-bishop-king-h2',
  'light-squared-bishop-king-e4',
  'dark-squared-bishop-king-g8',
  'dark-squared-bishop-king-g2',
  'dark-squared-bishop-king-f3',
  'dark-squared-bishop-king-f4',
];

const NEW_NAMES = [
  'Level 1 — The Light-Squared Corner',
  'Level 2 — A Second Light-Squared Start',
  'Level 3 — A Harder Light-Squared Start',
  'Level 4 — The Full Technique, Light Squares',
  'Level 5 — The Dark-Squared Corner',
  'Level 6 — A Second Dark-Squared Start',
  'Level 7 — A Harder Dark-Squared Start',
  'Level 8 — Final Test: The Full Technique, Dark Squares',
];

const byId = new Map(course.lines.map((line) => [line.id, line]));
const kept = KEEP_IDS.map((id) => {
  const line = byId.get(id);
  if (!line) throw new Error(`line not found: ${id}`);
  return line;
});

kept.forEach((line, i) => { line.name = NEW_NAMES[i]; });

course.lines = kept;
course.description = 'The hardest basic checkmate: drive the king to the corner your bishop controls, then deliver mate with king, bishop, and knight working together.';

writeFileSync(path, `${stringifyAsciiJson(course)}\n`);
process.stderr.write(`wrote ${path} with ${course.lines.length} levels (pruned from 12, no line rebuilt).\n`);
