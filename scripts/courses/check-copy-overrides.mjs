#!/usr/bin/env node
/**
 * scripts/courses/check-copy-overrides.mjs [--dump <file.json>]
 *
 * Read-only checker for the `course_copy_overrides` table (see
 * supabase/20261002_course_copy_overrides.sql). Validates every row against
 * the current content/courses/*.json files using the same rules the
 * /api/course-copy-overrides route enforces at request time
 * (src/lib/courses/copyOverrides.js), plus advisory-only staleness flags.
 *
 * Does NOT catch chess-incorrect text (e.g. a coachText claiming the wrong
 * side has the opposition) — that still needs human review.
 *
 * Usage:
 *   node scripts/courses/check-copy-overrides.mjs --dump <file.json>
 *     Reads rows from a JSON array file (as exported from SQL), e.g.
 *     `select line_id, ply, field, value, course_id from course_copy_overrides`.
 *   node scripts/courses/check-copy-overrides.mjs
 *     Reads every row directly from Supabase (SELECT only, never writes).
 *     Requires PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the
 *     environment, same as scripts/courses/apply-copy-overrides.mjs:
 *     `set -a && source .env && set +a && node scripts/courses/check-copy-overrides.mjs`.
 *
 * Exits 1 if any row has an error-level finding, 0 otherwise.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { checkCopyOverrides } from '../../src/lib/courses/copyOverrides.js';

function loadCoursesById() {
  const dir = resolve(process.cwd(), 'content/courses');
  /** @type {Record<string, unknown>} */
  const coursesById = {};
  for (const filename of readdirSync(dir)) {
    if (!filename.endsWith('.json')) continue;
    const id = filename.slice(0, -'.json'.length);
    coursesById[id] = JSON.parse(readFileSync(resolve(dir, filename), 'utf8'));
  }
  return coursesById;
}

async function loadRows() {
  const dumpFlagIndex = process.argv.indexOf('--dump');
  if (dumpFlagIndex !== -1) {
    const dumpPath = process.argv[dumpFlagIndex + 1];
    if (!dumpPath) {
      process.stderr.write('usage: node scripts/courses/check-copy-overrides.mjs --dump <file.json>\n');
      process.exit(1);
    }
    return JSON.parse(readFileSync(resolve(process.cwd(), dumpPath), 'utf8'));
  }

  const url = process.env.PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    process.stderr.write('PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in the environment.\n');
    process.exit(1);
  }
  const { createClient } = await import('@supabase/supabase-js');
  const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await supabase
    .from('course_copy_overrides')
    .select('course_id, line_id, ply, field, value');
  if (error) {
    process.stderr.write(`Supabase read failed: ${error.message}\n`);
    process.exit(1);
  }
  return data ?? [];
}

function describeRow(row) {
  return `${row.course_id}/${row.line_id}/ply${row.ply}/${row.field}`;
}

async function main() {
  const rows = await loadRows();
  const coursesById = loadCoursesById();
  const results = checkCopyOverrides(rows, coursesById);

  const errors = results.filter((r) => !r.ok);
  const moveMismatches = results.filter((r) => r.ok && r.flags.includes('move-mismatch'));
  const redundant = results.filter((r) => r.ok && r.flags.includes('redundant'));

  if (errors.length) {
    process.stdout.write(`\n=== Errors (${errors.length}) — dropped by the API, must be fixed or deleted ===\n`);
    for (const r of errors) {
      process.stdout.write(`  ${describeRow(r.row)}: ${r.reason}\n`);
    }
  }

  if (moveMismatches.length) {
    process.stdout.write(`\n=== Warnings (${moveMismatches.length}) — "Play <SAN>." doesn't match the step's move, possibly stale ===\n`);
    for (const r of moveMismatches) {
      process.stdout.write(`  ${describeRow(r.row)}\n`);
    }
  }

  if (redundant.length) {
    process.stdout.write(`\n=== Info (${redundant.length}) — byte-identical to the file text, override does nothing ===\n`);
    for (const r of redundant) {
      process.stdout.write(`  ${describeRow(r.row)}\n`);
    }
  }

  process.stdout.write(
    `\n${rows.length} row(s) checked: ${errors.length} error(s), ${moveMismatches.length} warning(s), ${redundant.length} info.\n` +
      'Note: this only checks that rows point at a real, learner-reachable step with a valid field.\n' +
      'It cannot check whether the text itself is chess-accurate (e.g. who holds the opposition) — that still needs human review.\n',
  );

  process.exit(errors.length ? 1 : 0);
}

main();
