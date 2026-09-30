/**
 * scripts/courses/generate-line.mjs
 *
 * The per-line pipeline, generalized from what was originally
 * generate-lucena.mjs's single hardcoded line: verify the start position
 * against its expected result, build the main line (a forced win sequence
 * for 'win' lines, a short best-try-vs-best-defense demonstration for
 * 'draw' lines), build practice variants, extract facts, generate + verify
 * coach text. Every move and claim is tablebase-checked — nothing here
 * differs from the original single-line pipeline's verification standard,
 * it's just parameterized over (startFen, pawnFile, expectedResult) instead
 * of always calling findCanonicalPosition().
 *
 * Returns a report object for the course-level orchestrator. A line whose
 * start position doesn't verify against its claimed expectedResult is
 * dropped (not thrown) — the caller decides what to do with a drop.
 */

import { tablebase } from './lib/tablebase.mjs';
import { buildMainLine, buildDrawLine, buildGenericLine } from './mainline.mjs';
import { buildVariants } from './variants.mjs';
import { buildFacts } from './facts.mjs';
import { selectKeyMoments, generateCoachText } from './coachText.mjs';
import { verifyCoachText } from './verify.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';

export async function generateLine(spec, ctx) {
  // `pawnFile` set => Lucena's checkpoint-steered builder (cut-off-king /
  // king-out / build-bridge vocabulary). Not set => every other course
  // uses the generic, checkpoint-free builder — its technique doesn't
  // share Lucena's vocabulary, so there's nothing meaningful to steer
  // toward; both sides just play the tablebase-best, repetition-avoiding
  // move for their side.
  const { id, name, techniqueSummary, distinctnessNote, startFen, pawnFile, expectedResult, maxPlies } = spec;
  const { ranker, coachCache, model, maxAttempts, skipCoachText, apiBroken, log, variantTarget = 24 } = ctx;

  log(`\n--- line: ${name} ---`);

  const legality = validateGeneratedPosition(startFen);
  if (!legality.valid) {
    return { name, id, droppedReason: `illegal start position: ${legality.reasons.join('|')}` };
  }

  const tb = await tablebase(startFen);
  if (!tb) return { name, id, droppedReason: 'tablebase lookup failed for the start position' };
  if (tb.category !== expectedResult) {
    return { name, id, droppedReason: `expected ${expectedResult} but the tablebase says ${tb.category} — dropped, not shipped` };
  }

  let steps, checkpointAchievedAtPly;
  try {
    if (pawnFile != null && expectedResult === 'win') {
      ({ steps, checkpointAchievedAtPly } = maxPlies != null
        ? await buildMainLine(startFen, pawnFile, ranker, log, maxPlies)
        : await buildMainLine(startFen, pawnFile, ranker, log));
    } else if (pawnFile != null) {
      ({ steps, checkpointAchievedAtPly } = await buildDrawLine(startFen, ranker, log, maxPlies ?? 8));
    } else {
      ({ steps, checkpointAchievedAtPly } = await buildGenericLine(startFen, expectedResult, ranker, log, maxPlies));
    }
  } catch (e) {
    return { name, id, droppedReason: `main line generation failed: ${e.message}` };
  }
  if (!steps.length) return { name, id, droppedReason: 'main line generation produced no moves' };

  // variants.mjs is pawn-anchored (every transform shifts/mirrors
  // around a pawn+king anchor) — courses with no pawn at all (Queen vs
  // Rook, Rook vs Bishop, Rook vs Knight, Stalemate/Perpetual) simply
  // don't get Practice variants. Practice mode already falls back
  // cleanly to the start position alone when a line has none.
  const hasPawn = startFen.split(' ')[0].toLowerCase().includes('p');
  let variants = [];
  if (hasPawn) {
    log(`  variants...`);
    variants = await buildVariants(startFen, tb.dtz, { target: variantTarget, log: () => {}, expectedResult });
    log(`  ${variants.length} variants`);
  } else {
    log(`  no pawn in this position — skipping practice variants`);
  }

  const facts = buildFacts(steps, expectedResult);

  let coachTextByPly = new Map();
  const verifyResults = new Map();

  if (!skipCoachText && !apiBroken) {
    const keyMoments = selectKeyMoments(facts);
    log(`  ${keyMoments.length} key moments for coach text`);
    for (const fact of keyMoments) {
      const cacheKey = `${id}:${fact.ply}:${fact.uci}`;
      const cached = coachCache[cacheKey];
      let accepted = null;
      let attempts = 0;
      if (cached?.verified) {
        accepted = cached.text;
      } else {
        while (attempts < maxAttempts && !accepted) {
          attempts++;
          const generated = await generateCoachText([fact], { model, log: () => {} });
          const text = generated.get(fact.ply);
          if (!text) continue;
          const result = verifyCoachText(text, fact);
          if (result.ok) accepted = text;
        }
      }
      if (accepted) {
        coachTextByPly.set(fact.ply, accepted);
        verifyResults.set(fact.ply, { ok: true });
        coachCache[cacheKey] = { text: accepted, verified: true };
      } else {
        verifyResults.set(fact.ply, { ok: false, issues: [`failed verification after ${attempts} attempts`] });
      }
    }
  } else if (apiBroken) {
    for (const fact of facts) verifyResults.set(fact.ply, { ok: false, issues: ['Claude API unavailable this run'] });
  }

  return {
    id, name, techniqueSummary, distinctnessNote, startFen, expectedResult,
    tb, checkpointAchievedAtPly, facts, coachTextByPly, verifyResults, variants,
    useCheckpoints: pawnFile != null && expectedResult === 'win',
  };
}
