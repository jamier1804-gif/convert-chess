/**
 * scripts/courses/generate-course.mjs
 *
 * Orchestrates generate-line.mjs across every line in a course: one
 * Stockfish ranker, one coach-text cache, one Claude API pre-flight check
 * (not re-done per line), then merges every line that verified into one
 * course JSON plus one condensed review report. A line that fails its
 * start-position verification is dropped, not shipped, and shows up in
 * the report's "Dropped" section with the reason.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { generateLine } from './generate-line.mjs';
import { buildLineJson, buildCourseJson, writeCourseJson, writeCourseReviewReport } from './output.mjs';
import { generateCoachText } from './coachText.mjs';
import { makeRanker } from './lib/stockfish.mjs';
import { saveTbCache, tbStats, quitTablebase } from './lib/tablebase.mjs';

const COACH_CACHE_PATH = 'scripts/courses/.coachcache.json';
function loadCoachCache() {
  if (!existsSync(COACH_CACHE_PATH)) return {};
  try { return JSON.parse(readFileSync(COACH_CACHE_PATH, 'utf-8')); } catch { return {}; }
}
function saveCoachCache(cache) {
  try { writeFileSync(COACH_CACHE_PATH, JSON.stringify(cache)); } catch { /* ignore */ }
}

/**
 * courseSpec: { id, trackId, title, description, lineSpecs: [...] }
 * options: { outPath, reportPath, model, sfPath, skipCoachText, maxAttempts, variantTarget, log }
 * Returns { courseJson, shipped, dropped } for the caller to summarize.
 */
export async function runCourse(courseSpec, options = {}) {
  const {
    outPath = `content/courses/${courseSpec.id}.json`,
    reportPath = `scripts/courses/reports/${courseSpec.id}-review.md`,
    model = process.env.COURSE_COACH_MODEL || 'claude-sonnet-4-6',
    sfPath = '/opt/homebrew/bin/stockfish',
    skipCoachText = false,
    maxAttempts = 3,
    variantTarget = 24,
    log = (...a) => process.stderr.write(a.join(' ') + '\n'),
  } = options;

  log(`=== Course: ${courseSpec.title} (${courseSpec.lineSpecs.length} candidate lines) ===`);

  const ranker = makeRanker(sfPath, { multiPv: 16, depth: 14 });
  await ranker.ready;

  const coachCache = loadCoachCache();
  let apiBroken = false;
  if (!skipCoachText) {
    log('pre-flight: checking Claude API access...');
    // Use the first line's first fact-shaped probe indirectly by just
    // trying a trivial generation against the first line spec's own
    // start position once real facts exist — simplest robust check is to
    // attempt a real call on a tiny synthetic fact and see if anything
    // comes back at all.
    const probeFact = {
      ply: 1, mover: 'white', fenBefore: courseSpec.lineSpecs[0].startFen, san: 'Kb1', uci: 'a1b1',
      fenAfter: courseSpec.lineSpecs[0].startFen, checkpointId: null, alternatives: [],
    };
    const probe = await generateCoachText([probeFact], { model, log: () => {} });
    apiBroken = !probe.get(1);
    log(apiBroken ? '  API unavailable this run — every line ships without coach text.' : '  API OK.');
  }

  const lineReports = [];
  for (const spec of courseSpec.lineSpecs) {
    const report = await generateLine(spec, {
      ranker, coachCache, model, maxAttempts, skipCoachText, apiBroken, log, variantTarget,
    });
    lineReports.push(report);
    if (report.droppedReason) log(`  DROPPED: ${report.name} — ${report.droppedReason}`);
  }

  ranker.quit();
  saveTbCache();
  quitTablebase(); // no-op unless the local Syzygy backend spawned a process
  saveCoachCache(coachCache);
  log(`tablebase: ${JSON.stringify(tbStats())}`);

  const shipped = lineReports.filter((r) => !r.droppedReason);
  const dropped = lineReports.filter((r) => r.droppedReason);

  const courseJson = buildCourseJson({
    id: courseSpec.id, trackId: courseSpec.trackId, title: courseSpec.title, description: courseSpec.description,
    lines: shipped.map((r) => buildLineJson(r)),
  });
  writeCourseJson(outPath, courseJson);
  writeCourseReviewReport(reportPath, { title: courseSpec.title, lineReports });

  log(`wrote ${outPath} (${shipped.length} lines) and ${reportPath}`);

  return { courseJson, shipped, dropped, outPath, reportPath };
}
