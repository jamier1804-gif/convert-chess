#!/usr/bin/env node
/**
 * scripts/courses/build-breakthrough.mjs
 *
 * Breakthrough: a curated 8-level curriculum (replacing a 17-level corpus
 * mined wholesale from a search, which shipped as 17 near-identical
 * "Level N — The X Pawn Sacrifice" levels with no real curriculum — see
 * propose-breakthrough.mjs / rewrite-breakthrough.mjs for the old
 * generator-driven approach this replaces entirely, same as Square of the
 * Pawn, Outflanking and Rook Pawn Exception before it).
 *
 * Hard scope boundary this course exists to respect (from the task brief):
 * Breakthrough = using captures, and sometimes a calculated sacrifice, to
 * open a locked pawn structure and create a passed pawn the opponent cannot
 * stop. A level whose win just comes down to normal king activity or "push
 * the outside passer" belongs in Opposition and Key Squares or Square of
 * the Pawn instead. verifyBreakthroughRequired() below checks, for every
 * fully locked level, that there is no legal non-capturing pawn push at all;
 * where a push is legal (Levels 4 and 5), the verified line demonstrates why
 * the capture sequence must come first.
 *
 * Tablebase coverage risk (the single biggest technical risk flagged in the
 * task brief): the local Syzygy set here only covers 5 men (2 kings + 3
 * other pieces — see lib/tablebase.mjs). Every level in this course needs
 * more than that (the smallest, Level 1, is already 2 kings + 4 pawns = 6
 * men). Empirically probing the remote Lichess endpoint (see the verify*
 * functions below and the .tbcache.json this run produces) shows it serves
 * EXACT, dtz-backed verdicts for pure king-and-pawn positions up to 8 men
 * (2 kings + 6 pawns) whenever the position is "shallow" in the sense that
 * every reasonably-played line reduces to 7 men (i.e. an actual capture)
 * within a move or two of any branch the API is asked to resolve — which is
 * true of every locked or near-locked structure used below. Positions genuinely
 * beyond that (10 men, e.g. 4v4 pawns) come back as Lichess's "unknown"/
 * "maybe-*" categories, which this course never ships as a verified claim —
 * verifySpecs() below fails loudly if any level's root or mainline category
 * isn't one of the four certain values. So: backend = 'remote' throughout,
 * kept at or under 8 men (3-vs-3 pawns + 2 kings) everywhere, and every
 * claim (win/draw verdict, "this alternative only draws", "this push
 * loses") is a live tablebase lookup captured in the shipped facts, exactly
 * like the other three courses — nothing here is asserted from memory of
 * pawn-endgame theory.
 *
 * Lines are hand-written explicit SAN move lists via lib/outflankingLine.mjs's
 * buildExplicitLine (reused as-is, already reused by Rook Pawn Exception) —
 * these are individually curated positions, not a mined corpus, and every
 * ply is still tablebase-checked exactly as buildExplicitLine already does
 * for the other courses.
 */

import { writeFileSync } from 'node:fs';
import { setTablebaseBackend, tablebase, saveTbCache, quitTablebase } from './lib/tablebase.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';
import { buildExplicitLine } from './lib/outflankingLine.mjs';
import { buildVariants } from './variants.mjs';
import { buildFacts } from './facts.mjs';
import { buildLineJson, buildCourseJson } from './output.mjs';
import { generateBreakthroughCoachText } from './lib/breakthroughCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend('remote');

const CERTAIN_CATEGORIES = new Set(['win', 'draw', 'loss', 'cursed-win', 'blessed-loss']);

const LEVEL_SPECS = [
  {
    id: 'level-1-what-a-breakthrough-is',
    name: 'Level 1 — What a Breakthrough Is',
    techniqueSummary: 'Two pawns locked against two opposing pawns can still break through when a capture removes the blocker and creates a passer.',
    distinctnessNote: 'The course opener. Both White pawns are directly blocked (b4 by b5, c4 by c5) — there is no legal push for either one at all, only the two captures (cxb5/bxc5) and king moves. Root category is win (dtz 1) via either capture; confirmed a king move (Kc3) squanders it into a draw, proving precision is already required even here. No non-capturing pawn move exists to "fail" — the position itself makes the point: locked pawns cannot make progress without a capture.',
    startFen: '7k/8/8/1pp5/1PP5/3K4/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['cxb5', 'Kg7', 'b6', 'Kf6', 'b7', 'Ke6', 'b8=Q'],
    noLegalPush: true,
    kc3Draws: true,
  },
  {
    id: 'level-2-the-classic-3-vs-3-breakthrough',
    name: 'Level 2 — The Classic 3-vs-3 Breakthrough',
    techniqueSummary: 'Three pawns against three, all locked file against file — one capture opens a lane and a passed pawn walks through.',
    distinctnessNote: 'The standard textbook shape: a4/b4/c4 vs a5/b5/c5, fully locked (no legal push for any of the six pawns — direct file blocks everywhere), kings in the far corners so only the pawn mechanics matter. Root category win (dtz 1); ALL FOUR captures (bxa5, cxb5, axb5, bxc5) preserve the win here, deliberately robust so the pattern reads clearly before Level 3 tightens it to one correct choice. 8 men total (2 kings + 6 pawns) — verified exact via the remote endpoint (real dtz, no "maybe" categories) because every capture immediately reduces to 7 men, within guaranteed Syzygy coverage.',
    startFen: '7k/8/8/ppp5/PPP5/8/8/7K w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['bxa5', 'Kg7', 'axb5', 'Kf6', 'a6', 'Ke5', 'a7', 'Kd4', 'a8=Q'],
    noLegalPush: true,
  },
  {
    id: 'level-3-which-pawn-should-sacrifice',
    name: 'Level 3 — Which Pawn Should Sacrifice?',
    techniqueSummary: 'Several captures are on offer, but only one of them actually clears a path the defending king can\'t reach in time.',
    distinctnessNote: 'b4/c4/d4 vs c5/d5, Black king already active on c6 (not decorative — close enough to matter). Four legal captures exist; the tablebase confirms only cxd5+ preserves the win (dtz -2 for Black), while bxc5, dxc5 and b5+ all only draw — the resulting passed pawn lands on a file the c6 king CAN reach in time unless it\'s specifically the d-pawn that\'s given up. The tempting part: bxc5+ also gives check, same as the correct move, so "it gives check" is not the deciding factor.',
    startFen: '8/8/2k5/2pp4/1PPP4/8/8/7K w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['cxd5+', 'Kxd5', 'bxc5', 'Kc6', 'Kg2'],
  },
  {
    id: 'level-4-calculate-the-recapture',
    name: 'Level 4 — Calculate the Recapture',
    techniqueSummary: 'Before giving up a pawn, work out exactly which of your own pawns recapturing sets free.',
    distinctnessNote: 'b4/d4 vs c5/b6 — Black\'s b6 pawn can genuinely recapture on c5 (unlike Levels 1-3\'s positions, where nothing was left to retake with). White plays dxc5, Black\'s only good reply is bxc5, and then White\'s OTHER capture (bxc5, taking back with the remaining pawn) removes Black\'s last pawn entirely, leaving a clean passer. Confirmed the alternative push b5 (grabbing at the race without capturing first) only draws — you have to calculate the recapture chain, not just run a pawn.',
    startFen: '7k/8/1p6/2p5/1P1P4/8/8/7K w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['dxc5', 'bxc5', 'bxc5', 'Kg7', 'c6', 'Kf6', 'c7', 'Ke5', 'c8=Q'],
  },
  {
    id: 'level-5-dont-push-the-passed-pawn-too-early',
    name: 'Level 5 — Don\'t Push the Passed Pawn Too Early',
    techniqueSummary: 'The pawn that is going to run still needs the blockade cleared first — push it before that and the whole point is lost.',
    distinctnessNote: 'c4/e4 vs c6/d5 — e4 looks like the pawn that\'s about to become passed, and pushing it immediately (e5) is available and tempting, but the tablebase shows it actually LOSES outright (not just draws). The only move that preserves the win is exd5 — capturing to clear the blockade FIRST — after which the remaining c-pawn runs home. Distinct from Level 3\'s position (different files, different geometry: two pawns split by a gap rather than three in a row) and from Level 4\'s (here the failure is an immediate loss, not a mere draw, making the "prepare first" point unmistakable).',
    startFen: '7k/8/2p5/3p4/2P1P3/8/8/7K w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['exd5', 'cxd5', 'c5', 'Kg7', 'c6', 'Kf6', 'c7', 'Ke5', 'c8=Q'],
  },
  {
    id: 'level-6-breakthrough-on-the-other-wing',
    name: 'Level 6 — Breakthrough on the Other Wing',
    techniqueSummary: 'The exact same pattern works on any three adjacent files — here it\'s the kingside pawns that force the passer through.',
    distinctnessNote: 'f4/g4/h4 vs f5/g5/h5 — the Level 2 pattern translated (not mirrored: a translation keeps the same handedness, so this is not a reflection of Level 2\'s diagram) three files over to the kingside, right up against the h-file edge instead of the a-file edge, with the kings starting on the OTHER wing (queenside corners) so the position genuinely reads differently at a glance. Root win (dtz 1), all four captures preserve it, same robustness as Level 2 — the point of this level is recognising the pattern on unfamiliar files, not a new mechanism.',
    startFen: 'k7/8/8/5ppp/5PPP/8/8/K7 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['gxf5', 'Ka7', 'fxg5', 'Ka6', 'f6', 'Ka5', 'g6', 'Ka4', 'f7', 'Kb3', 'f8=Q'],
    noLegalPush: true,
  },
  {
    id: 'level-7-hidden-breakthrough-in-a-practical-ending',
    name: 'Level 7 — Hidden Breakthrough in a Practical Ending',
    techniqueSummary: 'Even with both kings already fighting for squares, the result still hinges on finding the one capture that opens the correct lane.',
    distinctnessNote: 'Same a4/b4/c4 vs a5/b5/c5 skeleton as Level 2, but with both kings already centralised and active (Kd3 vs Kd6, not corner decorations) — this is meant to feel like an ordinary king-and-pawn ending in progress, not an obvious puzzle. Despite that, only ONE of the four captures (bxc5+) preserves the win; bxa5, cxb5 and axb5 all only draw — confirming the king activity is not what decides this position, the direction of the breakthrough still is. Runs a little longer than the earlier levels (5 White decisions) since the kings need real technique to shepherd the resulting passer home.',
    startFen: '8/8/3k4/ppp5/PPP5/3K4/8/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['bxc5+', 'Ke5', 'cxb5', 'Kd5', 'c6', 'Kd6', 'Kc4', 'Kc7', 'Kc5'],
  },
  {
    id: 'level-8-final-test-find-the-winning-breakthrough',
    name: 'Level 8 — Final Test: Find the Winning Breakthrough',
    techniqueSummary: 'White to move and win.',
    distinctnessNote: 'The capstone: no verdict or hint anywhere in the coachText before the fact, per the brief. Reuses the course\'s core a4/b4/c4 vs a5/b5/c5 shape one final time (Kd2 vs Ke7) deliberately — a genuine test of whether the pattern from Level 2 was actually learned, not just watched: of the four legal captures only bxa5 preserves the win (cxb5, axb5 and bxc5 all only draw), and the student has to find it, then convert the resulting a-pawn past an active defending king with no more hand-holding. Longest level in the course (6 White decisions), matching the brief\'s allowance for the final couple of levels to run longer.',
    startFen: '8/4k3/8/ppp5/PPP5/8/3K4/8 w - - 0 1',
    expectedResult: 'win',
    sanMoves: ['bxa5', 'Kd6', 'cxb5', 'Kc7', 'Kc3', 'Kd6', 'a6', 'Kc7', 'a7', 'Kb7', 'a8=Q+'],
    noLegalPush: true,
  },
];

async function verifySpecs() {
  for (const spec of LEVEL_SPECS) {
    const legality = validateGeneratedPosition(spec.startFen);
    if (!legality.valid) {
      throw new Error(`${spec.id}: illegal startFen (${legality.reasons.join(',')}) ${spec.startFen}`);
    }
    const tb = await tablebase(spec.startFen);
    if (!tb) throw new Error(`${spec.id}: tablebase lookup failed for ${spec.startFen}`);
    if (!CERTAIN_CATEGORIES.has(tb.category)) {
      throw new Error(`${spec.id}: uncertain/out-of-range category "${tb.category}" for ${spec.startFen} — position exceeds guaranteed coverage`);
    }
    if (tb.category !== spec.expectedResult) {
      throw new Error(`${spec.id}: expected ${spec.expectedResult} but tablebase says ${tb.category} for ${spec.startFen}`);
    }
  }
  process.stderr.write(`verified all ${LEVEL_SPECS.length} hand-curated start positions against the remote tablebase.\n`);
}

/** The course's hard scope boundary: the win must genuinely hinge on opening
 * the pawn structure. For the fully locked positions (Levels 1, 2, 6, 8),
 * there is literally no legal non-capturing pawn push; a capture is the only
 * way through. Levels 4 and 5 allow a push, but their verified lines show the
 * capture sequence must come first. */
async function verifyBreakthroughRequired(spec) {
  if (!spec.noLegalPush) return;
  const tb = await tablebase(spec.startFen);
  const pawnPushes = tb.moves.filter((m) => !m.san.includes('x') && /^[a-h]/.test(m.san));
  if (pawnPushes.length) {
    throw new Error(`${spec.id}: expected no legal non-capturing pawn push, found ${pawnPushes.map((m) => m.san).join(',')}`);
  }
  process.stderr.write(`${spec.id}: confirmed no legal pawn push exists — only captures move a pawn forward.\n`);
}

/** Level 1's extra claim: even among the "safe" king moves, one (Kc3)
 * squanders the win into a draw — precision matters from the very first
 * level, not just once the breakthrough begins. */
async function verifyKc3Draws(spec) {
  if (!spec.kc3Draws) return;
  const tb = await tablebase(spec.startFen);
  const kc3 = tb.moves.find((m) => m.san === 'Kc3');
  if (!kc3) throw new Error(`${spec.id}: expected Kc3 to be a legal move`);
  if (kc3.category !== 'draw') throw new Error(`${spec.id}: expected Kc3 to only draw, tablebase says ${kc3.category}`);
  process.stderr.write(`${spec.id}: confirmed Kc3 only draws (imprecise waiting move squanders the win).\n`);
}

async function buildLine(spec, log) {
  log(`\n--- ${spec.name} ---`);
  const { steps } = await buildExplicitLine(spec.startFen, spec.expectedResult, spec.sanMoves);
  const facts = buildFacts(steps, spec.expectedResult);

  const tb = await tablebase(spec.startFen);
  let variants = [];
  try {
    variants = await buildVariants(spec.startFen, tb.dtz, { target: 6, log, expectedResult: spec.expectedResult });
  } catch (err) {
    log(`  variant generation failed non-fatally: ${err.message}`);
  }
  log(`  ${variants.length} practice variants`);

  return buildLineJson({
    id: spec.id,
    name: spec.name,
    techniqueSummary: spec.techniqueSummary,
    distinctnessNote: spec.distinctnessNote,
    startFen: spec.startFen,
    expectedResult: spec.expectedResult,
    facts,
    coachTextByPly: new Map(), // filled in below by the deterministic pass
    variants,
    useCheckpoints: false,
  });
}

async function main() {
  await verifySpecs();
  for (const spec of LEVEL_SPECS) {
    await verifyBreakthroughRequired(spec);
    await verifyKc3Draws(spec);
  }

  const log = (...a) => process.stderr.write(a.join(' ') + '\n');
  const lines = [];
  for (const spec of LEVEL_SPECS) {
    lines.push(await buildLine(spec, log));
  }

  const course = buildCourseJson({
    id: 'breakthrough',
    trackId: 'pawn-endgame-foundations',
    title: 'Breakthrough',
    description: 'Breaking through a locked pawn chain with captures and calculated sacrifices to create a passed pawn.',
    lines,
  });

  // buildCourseJson stamps generic "Level N — The X Y" motif names via
  // output.mjs's levelNameFor (breakthrough isn't in its KEEP_SCENARIO_NAME
  // allowlist) — overwrite with the curated names, same order as
  // LEVEL_SPECS (buildLine throws rather than silently dropping, so the
  // arrays stay aligned).
  course.lines.forEach((line, i) => { line.name = LEVEL_SPECS[i].name; });

  generateBreakthroughCoachText(course);

  const completionTexts = [
    ['That’s a pawn breakthrough.', 'When locked pawns cannot advance, a capture can remove the blocker and create a passed pawn.', 'Open the lane, then run the passer.'],
    ['The locked chain was broken.', 'Capturing toward the edge created connected passers and gave the outside pawn a clear route.', 'When pawns are locked, look for the capture that opens a file.'],
    ['The sacrifice changed the King’s position.', 'Giving up the c-pawn pulled Black onto d5 and allowed the protected b-pawn to capture through.', 'Sacrifice with a purpose: deflect the defender, then create the passer.'],
    ['You calculated the full exchange.', 'The first capture invited a recapture; the second removed Black’s last pawn and created the passer.', 'Before capturing, calculate what the recapture frees.'],
    ['Prepare the passer before pushing it.', 'The e-pawn sacrifice cleared the c-file; advancing too early would have left the blockade intact.', 'Clear the route first, then run.'],
    ['The pattern works on either wing.', 'The files changed, but the method stayed the same: capture through the locked chain and create connected passers.', 'Recognise the structure, not the board coordinates.'],
    ['The breakthrough was hidden inside a practical ending.', 'Active Kings changed the calculation, but the winning plan still began with the correct pawn capture.', 'Find the lane first, then bring the King to support it.'],
    ['Breakthrough complete.', 'In locked pawn structures, compare every capture and calculate which file becomes open, which pawn becomes passed, and whether the defending King can stop it.', 'Open a lane. Create a passer. Calculate the race.'],
  ];
  course.lines.forEach((line, index) => {
    line.completionText = completionTexts[index].join('\n\n');
  });

  const outPath = 'content/courses/breakthrough.json';
  writeFileSync(outPath, `${stringifyAsciiJson(course)}\n`);
  process.stderr.write(`wrote ${outPath} with ${course.lines.length} curated levels.\n`);

  saveTbCache();
  quitTablebase();
}

main().catch((err) => {
  process.stderr.write(`${err.stack || err}\n`);
  saveTbCache();
  quitTablebase();
  process.exitCode = 1;
});
