#!/usr/bin/env node
/**
 * scripts/courses/build-from-report.mjs
 *
 * Materializes a course's lineSpecs directly from its line-planning
 * search report (scripts/courses/reports/<slug>-lines-review.md) instead
 * of a hand-curated subset — the search's own accepted-candidate list
 * IS the "genuinely distinct" judgment (geometric-mirror dedup +
 * play-pattern-signature dedup), so this ships all of it rather than an
 * arbitrary cap. `extraLines` are pre-existing hand-verified lines
 * (e.g. a rook-pawn exception file the search space excluded) that get
 * appended after the search-derived ones, each tagged with an id.
 */

import { readFileSync } from 'node:fs';
import { runCourse } from './generate-course.mjs';

function parseReportLines(reportPath) {
  const md = readFileSync(reportPath, 'utf-8');
  const rows = md.split('\n').filter((l) => /^\|\s*\d+\s*\|/.test(l));
  return rows.map((row) => {
    const m = row.match(/^\|\s*(\d+)\s*\|\s*(.+?)\s*\|\s*`([^`]+)`\s*\|/);
    if (!m) throw new Error(`could not parse report row: ${row}`);
    const [, idx, name, fen] = m;
    return { idx: Number(idx), name: name.trim(), fen: fen.trim() };
  });
}

function slugify(name, idx) {
  const s = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `${s}-${idx}`;
}

/**
 * opts: { reportSlug, expectedResult, ... } (single source) OR
 *       { sources: [{ reportSlug, expectedResult, idPrefix? }], ... } (merge
 *       several — e.g. a win-lines report and a draw-lines report for the
 *       same topic, since each lineSpec already carries its own
 *       per-line expectedResult and generate-course.mjs handles mixed
 *       win/draw lines within one course fine).
 *       courseSpec: {id,trackId,title,description},
 *       techniqueSummary(name)=>string,
 *       extraLines: [{id,name,techniqueSummary,distinctnessNote,startFen,maxPlies,expectedResult}]
 */
export async function buildFromReport(opts) {
  const {
    reportSlug, expectedResult, sources: sourcesOpt,
    courseSpec, techniqueSummary, maxPlies = 16, extraLines = [],
  } = opts;

  const sources = sourcesOpt ?? [{ reportSlug, expectedResult }];

  const lineSpecs = [];
  for (const src of sources) {
    const reportPath = `scripts/courses/reports/${src.reportSlug}-lines-review.md`;
    const rows = parseReportLines(reportPath);
    const prefix = src.idPrefix ?? '';
    for (const r of rows) {
      lineSpecs.push({
        id: `${prefix}${slugify(r.name, r.idx)}`,
        name: r.name.length > 60 ? r.name.slice(0, 57) + '...' : r.name,
        techniqueSummary: techniqueSummary(r.name),
        distinctnessNote: r.name,
        startFen: r.fen,
        expectedResult: src.expectedResult,
        maxPlies,
      });
    }
  }

  for (const extra of extraLines) {
    lineSpecs.push({ ...extra, expectedResult: extra.expectedResult ?? expectedResult, maxPlies: extra.maxPlies ?? maxPlies });
  }

  const full = { ...courseSpec, lineSpecs };
  const { shipped, dropped } = await runCourse(full);
  process.stderr.write(`\n=== ${full.title}: ${shipped.length} shipped, ${dropped.length} dropped (of ${lineSpecs.length} candidates) ===\n`);
  for (const d of dropped) process.stderr.write(`  DROPPED: ${d.name} — ${d.droppedReason}\n`);
  return { shipped, dropped, candidateCount: lineSpecs.length };
}
