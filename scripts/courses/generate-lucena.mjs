#!/usr/bin/env node
/**
 * scripts/courses/generate-lucena.mjs
 *
 * One command, re-runnable and deterministic, that regenerates the Lucena
 * lesson JSON and its review report from scratch:
 *
 *   node scripts/courses/generate-lucena.mjs
 *   node scripts/courses/generate-lucena.mjs --model claude-sonnet-4-6
 *   node scripts/courses/generate-lucena.mjs --out static/courses/rook-endgames.json
 *   node scripts/courses/generate-lucena.mjs --skip-coach-text   # fast structural-only pass
 *
 * The pipeline is: canonical position -> main line (attacker/defender
 * moves, tablebase-verified) -> practice variants -> fact extraction ->
 * coach text (Claude) -> verification (regenerate on failure, up to
 * MAX_ATTEMPTS) -> course JSON + markdown review report.
 *
 * Every tablebase lookup and Claude call is cached to disk
 * (scripts/courses/.tbcache.json, scripts/courses/.coachcache.json) so a
 * re-run costs nothing once warm. There's no scripted randomness in this
 * pipeline (position/variant search order is deterministic), so no seed
 * flag is needed today — one is easy to add if a future line's generation
 * does need one.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { findCanonicalPosition } from './positions.mjs';
import { buildMainLine } from './mainline.mjs';
import { buildVariants } from './variants.mjs';
import { buildFacts } from './facts.mjs';
import { selectKeyMoments, generateCoachText } from './coachText.mjs';
import { verifyCoachText } from './verify.mjs';
import { buildCourseJson, writeCourseJson, writeReviewReport } from './output.mjs';
import { makeRanker } from './lib/stockfish.mjs';
import { saveTbCache, tbStats } from './lib/tablebase.mjs';

const args = process.argv.slice(2);
const opt = (name, def = null) => {
  const i = args.indexOf(name);
  return i !== -1 && args[i + 1] ? args[i + 1] : def;
};
const flag = (name) => args.includes(name);

const OUT_PATH = opt('--out', 'static/courses/rook-endgames.json');
const REPORT_PATH = opt('--report', 'scripts/courses/reports/lucena-review.md');
const MODEL = opt('--model', process.env.COURSE_COACH_MODEL || 'claude-sonnet-4-6');
const SF_PATH = opt('--stockfish', '/opt/homebrew/bin/stockfish');
const SKIP_COACH_TEXT = flag('--skip-coach-text');
const MAX_ATTEMPTS = parseInt(opt('--max-attempts', '3'), 10);

const COACH_CACHE_PATH = 'scripts/courses/.coachcache.json';
function loadCoachCache() {
  if (!existsSync(COACH_CACHE_PATH)) return {};
  try { return JSON.parse(readFileSync(COACH_CACHE_PATH, 'utf-8')); } catch { return {}; }
}
function saveCoachCache(cache) {
  try { writeFileSync(COACH_CACHE_PATH, JSON.stringify(cache)); } catch { /* ignore */ }
}

function log(...a) { process.stderr.write(a.join(' ') + '\n'); }

async function main() {
  log('=== Stage 1: canonical position ===');
  const canonicalPosition = await findCanonicalPosition(log);

  log('\n=== Stage 2/3: main line ===');
  const ranker = makeRanker(SF_PATH, { multiPv: 20, depth: 16 });
  await ranker.ready;
  const { steps, checkpointAchievedAtPly } = await buildMainLine(
    canonicalPosition.fen, canonicalPosition.pawnFile, ranker, log,
  );

  log('\n=== Stage 4: practice variants ===');
  const variants = await buildVariants(canonicalPosition.fen, canonicalPosition.tb.dtz, { target: 24, log });

  ranker.quit();
  saveTbCache();
  log(`\ntablebase cache: ${JSON.stringify(tbStats())}`);

  log('\n=== Stage 5: fact extraction ===');
  const facts = buildFacts(steps);
  log(`  ${facts.length} steps -> facts`);

  let coachTextByPly = new Map();
  const verifyResults = new Map();

  if (SKIP_COACH_TEXT) {
    log('\n=== Stage 6/7: coach text — SKIPPED (--skip-coach-text) ===');
  } else {
    log('\n=== Stage 6/7: coach text (generate + verify, up to ' + MAX_ATTEMPTS + ' attempts) ===');
    const keyMoments = selectKeyMoments(facts);
    log(`  ${keyMoments.length} key moments selected (of ${facts.length} total steps)`);

    const coachCache = loadCoachCache();
    const factByPly = new Map(facts.map((f) => [f.ply, f]));

    log('  pre-flight: checking Claude API access...');
    const preflight = await generateCoachText([keyMoments[0]], { model: MODEL, log });
    let apiBroken = !preflight.get(keyMoments[0].ply);
    if (apiBroken) {
      log('  pre-flight call produced no text — treating the API as unavailable for this run.');
      log('  every key moment will ship without coach text (flagged in the review report) rather than burn retries on a systemic failure.');
    } else {
      log('  pre-flight OK.');
    }

    for (const fact of keyMoments) {
      if (apiBroken && !coachCache[`${fact.ply}:${fact.uci}`]?.verified) {
        verifyResults.set(fact.ply, { ok: false, issues: ['Claude API unavailable for this run (see pre-flight check above)'] });
        continue;
      }
      const cacheKey = `${fact.ply}:${fact.uci}`;
      let accepted = null;
      let attempts = 0;

      // A previously-verified cached result short-circuits regeneration
      // entirely — re-running the pipeline after a code-only change (e.g.
      // a new variant transform) shouldn't re-spend LLM calls on text that
      // already passed.
      const cached = coachCache[cacheKey];
      if (cached?.verified) {
        accepted = cached.text;
        log(`  ply ${fact.ply}: using cached, verified text`);
      } else {
        while (attempts < MAX_ATTEMPTS && !accepted) {
          attempts++;
          const generated = await generateCoachText([fact], { model: MODEL, log });
          const text = generated.get(fact.ply);
          if (!text) { log(`  ply ${fact.ply}: attempt ${attempts} — no text generated`); continue; }
          const result = verifyCoachText(text, fact);
          if (result.ok) {
            accepted = text;
            log(`  ply ${fact.ply}: attempt ${attempts} — verified ✅  "${text.replace(/\n+/g, ' ')}"`);
          } else {
            log(`  ply ${fact.ply}: attempt ${attempts} — failed: ${result.issues.join('; ')}`);
          }
        }
      }

      if (accepted) {
        coachTextByPly.set(fact.ply, accepted);
        verifyResults.set(fact.ply, { ok: true });
        coachCache[cacheKey] = { text: accepted, verified: true };
      } else {
        log(`  ply ${fact.ply}: giving up after ${attempts} attempts — shipping without coach text, flagged in review report`);
        verifyResults.set(fact.ply, { ok: false, issues: [`failed verification after ${attempts} attempts`] });
      }
    }
    saveCoachCache(coachCache);
  }

  log('\n=== Stage 8: output ===');
  const courseJson = buildCourseJson({
    facts, coachTextByPly, checkpointAchievedAtPly,
    startFen: canonicalPosition.fen, variants,
  });
  writeCourseJson(OUT_PATH, courseJson);
  log(`  wrote ${OUT_PATH}`);

  writeReviewReport(REPORT_PATH, {
    facts, coachTextByPly, verifyResults, checkpointAchievedAtPly, variants, canonicalPosition,
  });
  log(`  wrote ${REPORT_PATH}`);

  log('\n=== done ===');
}

main().catch((e) => {
  log('FATAL', e && e.stack ? e.stack : String(e));
  process.exit(1);
});
