#!/usr/bin/env node
/**
 * scripts/courses/apply-manual-coach-text.mjs
 *
 * Merges hand-written coach text (scripts/courses/.coach-text-manual/
 * <courseId>.json, shape { lineId: { ply: text } }) into
 * content/courses/<courseId>.json — written by Claude directly instead
 * of through the Anthropic API (out of credits), but held to the exact
 * same verification gate as the automated path: verify.mjs's
 * verifyCoachText() re-checks that every move token mentioned is either
 * the played move or a listed alternative, and that the text ends with
 * an exact "Play <SAN>." naming the move actually played. A step whose
 * text fails is skipped (ships without a bubble) and reported — never
 * written unverified.
 *
 * Usage: node scripts/courses/apply-manual-coach-text.mjs <courseId>
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { verifyCoachText } from './verify.mjs';

const courseId = process.argv[2];
if (!courseId) { console.error('usage: node apply-manual-coach-text.mjs <courseId>'); process.exit(1); }

const coursePath = `content/courses/${courseId}.json`;
const manualPath = `scripts/courses/.coach-text-manual/${courseId}.json`;

const course = JSON.parse(readFileSync(coursePath, 'utf-8'));
const manual = JSON.parse(readFileSync(manualPath, 'utf-8'));

let applied = 0;
let failed = 0;

for (const line of course.lines) {
  const byPly = manual[line.id];
  if (!byPly) continue;
  for (const step of line.mainLine) {
    const text = byPly[String(step.ply)];
    if (!text) continue;
    const fact = { san: step.moveSan, alternatives: [] };
    const result = verifyCoachText(text, fact);
    if (!result.ok) {
      failed++;
      console.error(`FAIL ${line.id} ply ${step.ply}: ${result.issues.join('; ')}`);
      continue;
    }
    step.coachText = text;
    applied++;
  }
}

writeFileSync(coursePath, JSON.stringify(course, null, 2));
console.log(`Applied ${applied} coach-text entries to ${courseId}.json (${failed} failed verification and were skipped).`);
