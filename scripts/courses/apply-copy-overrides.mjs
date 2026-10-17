#!/usr/bin/env node
/**
 * scripts/courses/apply-copy-overrides.mjs <courseId>
 *
 * Pulls every live-edited coachText/coachPrompt/completionText override out
 * of the temporary `course_copy_overrides` Supabase table (see
 * supabase/20261002_course_copy_overrides.sql) and folds them into
 * content/courses/<courseId>.json in place.
 *
 * Run this once the wording pass on a course is done, then:
 *   1. Review the diff (git diff content/courses/<courseId>.json).
 *   2. Remove the "copy edit mode" block from
 *      src/routes/courses/[courseId]/[lineId]/learn/+page.svelte and the
 *      /api/course-copy-overrides route.
 *   3. DROP TABLE course_copy_overrides; in Supabase.
 *
 * Requires PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the
 * environment (same vars the app's server routes use — source .env first:
 * `set -a && source .env && set +a && node scripts/courses/apply-copy-overrides.mjs <courseId>`).
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { validateCopyOverride } from '../../src/lib/courses/copyOverrides.js';

const courseId = process.argv[2];
if (!courseId) {
  process.stderr.write('usage: node scripts/courses/apply-copy-overrides.mjs <courseId>\n');
  process.exit(1);
}

const url = process.env.PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  process.stderr.write('PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in the environment.\n');
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

const coursePath = resolve(process.cwd(), `content/courses/${courseId}.json`);
const course = JSON.parse(readFileSync(coursePath, 'utf8'));

const { data: rows, error } = await supabase
  .from('course_copy_overrides')
  .select('line_id, ply, field, value')
  .eq('course_id', courseId);

if (error) {
  process.stderr.write(`Supabase read failed: ${error.message}\n`);
  process.exit(1);
}

if (!rows || rows.length === 0) {
  process.stderr.write(`No overrides found for course "${courseId}" — nothing to apply.\n`);
  process.exit(0);
}

let applied = 0;
let skipped = 0;

for (const row of rows) {
  const result = validateCopyOverride(row, course);
  if (!result.ok) {
    process.stderr.write(`SKIP: ${result.reason} — line "${row.line_id}" (ply ${row.ply}, ${row.field})\n`);
    skipped++;
    continue;
  }

  const line = course.lines.find((candidate) => candidate.id === row.line_id);
  if (row.field === 'completionText') {
    line.completionText = row.value;
  } else {
    const step = line.mainLine.find((candidate) => candidate.ply === row.ply);
    step[row.field] = row.value;
  }
  applied++;
}

writeFileSync(coursePath, `${JSON.stringify(course, null, 2)}\n`);
process.stderr.write(`\n=== ${courseId}: ${applied} override(s) applied, ${skipped} skipped ===\n`);
process.stderr.write(`Review with: git diff ${coursePath}\n`);

if (skipped > 0) {
  process.stderr.write(`\n${skipped} row(s) were skipped — review the SKIP lines above before trusting this course.\n`);
  process.exit(1);
}
