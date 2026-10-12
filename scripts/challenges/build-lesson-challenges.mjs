#!/usr/bin/env node
// Builds content/challenges/<courseId>.json from scripts/challenges/specs/.
//
//   node scripts/challenges/build-lesson-challenges.mjs            # every spec
//   node scripts/challenges/build-lesson-challenges.mjs --remote   # Lichess API
//
// Nothing a spec says is trusted. For every drill this:
//   1. rejects illegal positions (the same generation-time check courses use)
//   2. computes results with best play from the tablebase:
//        safe-or-blunder — the verdict (does the proposed move change the
//                          result?) and, for a blunder, every move that
//                          punishes it; the author's `expect` must agree
//        convert-it      — the position must be a win for the side to move
//        hold-the-draw   — the position must be a draw for the side to move
//      and that some, but not all, moves keep the result (a real test)
//   3. checks the drill is decided by its lesson's rule (lib/concepts.mjs):
//        square     — the square rule's catch/promote prediction matches the
//                     tablebase for the position AND after every legal move
//                     (and after a proposed blunder, every reply), and the
//                     result doesn't change with the pawn side's king moved
//                     far away (so the square, not that king, decides)
//        opposition — every move that keeps the result takes the direct
//                     opposition, so the drill can't be solved without it
//                     (and a proposed blunder is a move that doesn't)
//   4. plays out each claim the copy makes and checks its result
// Any failure aborts the build with every error listed; nothing is written.
//
// The local backend (Syzygy WDL via Stockfish) covers up to 5 pieces, which
// is every pawn-endgame challenge. Use --remote for 6-7 piece positions.

import { readdirSync, writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Chess } from 'chess.js';
import { resultOf, moveResults } from '../courses/lib/verifyLesson.mjs';
import { setTablebaseBackend, saveTbCache, quitTablebase } from '../courses/lib/tablebase.mjs';
import { validateGeneratedPosition } from '../courses/lib/positionLegality.mjs';
import {
  squareVerdict,
  attackerKingFarAwayCandidates,
  kingsInDirectOpposition,
  withOtherSideToMove,
  fenAfter,
} from './lib/concepts.mjs';

const RANK = { loss: 0, draw: 1, win: 2 };
const SPECS_DIR = resolve('scripts/challenges/specs');
const OUT_DIR = resolve('content/challenges');
const MODES = ['safe-or-blunder', 'convert-it', 'hold-the-draw'];

const sideToMove = (fen) => (fen.split(' ')[1] === 'b' ? 'black' : 'white');
const otherSide = (side) => (side === 'white' ? 'black' : 'white');
const pawnSide = (fen) => (/P/.test(fen.split(' ')[0]) ? 'white' : 'black');
const uciOf = (move) => move.from + move.to + (move.promotion ?? '');

function legalMoves(fen) {
  return new Chess(fen).moves({ verbose: true }).map(uciOf);
}

/** Moves for the side to move at `fen` that keep its best result. */
async function keepingMoves(fen) {
  const side = sideToMove(fen);
  const result = await resultOf(fen, side);
  const results = await moveResults(fen, side);
  return {
    result,
    total: results.size,
    accepted: [...results].filter(([, r]) => r === result).map(([uci]) => uci),
  };
}

// The square rule must call every move at `fen` the way the tablebase does.
async function checkSquarePartition(fen, label, fail) {
  const side = pawnSide(fen);
  for (const uci of legalMoves(fen)) {
    const after = fenAfter(fen, uci);
    const verdict = squareVerdict(after);
    if (!verdict) continue; // the pawn was captured or promoted
    const actual = await resultOf(after, side);
    const predicted = verdict === 'catch' ? 'draw' : 'win';
    if (actual !== predicted) fail(`${label}after ${uci} the square rule says "${verdict}" but the tablebase says ${actual}`);
  }
}

async function checkSquareConcept(item, fail) {
  const side = pawnSide(item.fen);
  const verdict = squareVerdict(item.fen);
  if (!verdict) return fail('square concept needs exactly one pawn against a bare king');
  const actual = await resultOf(item.fen, side);
  const predicted = verdict === 'catch' ? 'draw' : 'win';
  if (actual !== predicted) {
    fail(`the square rule says "${verdict}" but the tablebase says ${actual} for the pawn's side; the square does not decide this position`);
  }

  const far = attackerKingFarAwayCandidates(item.fen).find((fen) => validateGeneratedPosition(fen).valid);
  if (!far) fail('no legal position with the pawn side\'s king moved far away');
  else if ((await resultOf(far, side)) !== actual) {
    fail(`the pawn side's king decides this, not the square: with it moved away (${far}) the result changes`);
  }

  await checkSquarePartition(item.fen, '', fail);
  if (item.kind === 'safe-or-blunder') {
    const after = fenAfter(item.fen, item.proposedMove);
    if (after) await checkSquarePartition(after, `after ${item.proposedMove}, `, fail);
  }
}

async function checkOppositionConcept(item, accepted, fail) {
  for (const uci of accepted) {
    if (!kingsInDirectOpposition(fenAfter(item.fen, uci))) {
      fail(`${uci} keeps the result without taking the opposition, so the drill does not test it`);
    }
  }
  if (item.kind === 'safe-or-blunder' && kingsInDirectOpposition(fenAfter(item.fen, item.proposedMove) ?? item.fen)
    && !accepted.includes(item.proposedMove)) {
    fail(`the proposed blunder ${item.proposedMove} takes the opposition, so the opposition is not what it gets wrong`);
  }
}

async function checkClaims(item, fail) {
  for (const claim of item.claims ?? []) {
    let fen = claim.otherSideToMove ? withOtherSideToMove(item.fen) : item.fen;
    const label = `claim ${claim.otherSideToMove ? '(other side to move) ' : ''}${claim.line.join(' ') || '(position)'}`;
    if (!validateGeneratedPosition(fen).valid) { fail(`${label}: start position is illegal`); continue; }
    for (const uci of claim.line) {
      fen = fen && fenAfter(fen, uci);
      if (!fen) break;
    }
    if (!fen) { fail(`${label}: contains an illegal move`); continue; }
    const actual = await resultOf(fen, claim.side);
    if (actual !== claim.result) fail(`${label}: claims ${claim.result} for ${claim.side}, the tablebase says ${actual}`);
  }
}

async function buildSafeOrBlunder(item, common, fail) {
  const mover = sideToMove(item.fen);
  const { result: before, accepted } = await keepingMoves(item.fen);
  const after = fenAfter(item.fen, item.proposedMove);
  if (!after) { fail(`proposed move ${item.proposedMove} is illegal`); return { built: null, accepted }; }
  const afterResult = await resultOf(after, mover);
  const verdict = RANK[afterResult] < RANK[before] ? 'blunder' : 'safe';
  if (item.expect && item.expect !== verdict) {
    fail(`expected "${item.expect}", but the tablebase says ${item.proposedMove} is ${verdict} (${before} before, ${afterResult} after)`);
  }

  let refutation = null;
  if (verdict === 'blunder') {
    const refuter = otherSide(mover);
    const punish = await keepingMoves(after);
    if (punish.accepted.length === punish.total) fail(`every reply punishes ${item.proposedMove}, so the refutation tests nothing`);
    if (!punish.accepted.includes(item.refutationSolution)) {
      fail(`refutation ${item.refutationSolution} does not punish ${item.proposedMove}: it does not keep the ${punish.result} for ${refuter}`);
    }
    if (!item.refutationFailText) fail('a blunder needs refutationFailText');
    refutation = { accepted: punish.accepted, solution: item.refutationSolution, failText: item.refutationFailText };
  } else if (item.refutationSolution) {
    fail('a safe move has nothing to refute; remove refutationSolution');
  }

  return {
    built: { ...common, moverSide: mover, proposedMove: item.proposedMove, verdict, refutation },
    accepted,
  };
}

async function buildPlay(item, common, fail) {
  const learnerSide = sideToMove(item.fen);
  const { result, accepted, total } = await keepingMoves(item.fen);
  if (item.expect && item.expect !== result) fail(`expected a ${item.expect}, but the tablebase gives ${result} for ${learnerSide}`);
  if (accepted.length === 0) fail('no move keeps the result');
  if (accepted.length === total) fail('every legal move keeps the result, so nothing is being tested');

  if (item.kind === 'convert-it') {
    if (result !== 'win') fail('a Convert It drill needs a winning position');
    if (!['promote', 'checkmate'].includes(item.goal)) fail(`unknown goal ${item.goal}`);
    if (!(item.maxLearnerMoves > 0)) fail('maxLearnerMoves must be positive');
    return { built: { ...common, learnerSide, result, goal: item.goal, maxLearnerMoves: item.maxLearnerMoves }, accepted };
  }
  if (result !== 'draw') fail('a Hold the Draw drill needs a drawn position');
  if (!['trickiest', 'prefer-pawn-push'].includes(item.attacker)) fail(`unknown attacker ${item.attacker}`);
  if (!(item.surviveMoves > 0)) fail('surviveMoves must be positive');
  return { built: { ...common, learnerSide, result, surviveMoves: item.surviveMoves, attacker: item.attacker }, accepted };
}

async function buildItem(item, fail) {
  const legality = validateGeneratedPosition(item.fen);
  if (!legality.valid) { fail(`illegal position (${legality.reasons.join(', ')})`); return null; }
  if (!MODES.includes(item.kind)) { fail(`unknown drill kind ${item.kind}`); return null; }
  const common = {
    id: item.id,
    kind: item.kind,
    fen: item.fen,
    prompt: item.prompt,
    explanation: item.explanation,
    failText: item.failText,
  };
  const { built, accepted } = item.kind === 'safe-or-blunder'
    ? await buildSafeOrBlunder(item, common, fail)
    : await buildPlay(item, common, fail);

  if (item.concept === 'square') await checkSquareConcept(item, fail);
  else if (item.concept === 'opposition') await checkOppositionConcept(item, accepted, fail);
  else fail(`unknown concept ${item.concept}`);
  await checkClaims(item, fail);
  return built;
}

export async function buildCourse(spec) {
  const errors = [];
  const course = JSON.parse(readFileSync(resolve(`content/courses/${spec.courseId}.json`), 'utf8'));
  const out = { courseId: spec.courseId, challenges: {} };

  for (const challenge of spec.challenges) {
    if (!course.learnLineIds?.includes(challenge.lessonId)) {
      errors.push(`${challenge.lessonId}: not a lesson in ${spec.courseId}`);
      continue;
    }
    const items = [];
    for (const item of challenge.items) {
      const fail = (message) => errors.push(`${challenge.lessonId}/${item.id}: ${message}`);
      const built = await buildItem(item, fail);
      if (built) items.push(built);
    }
    out.challenges[challenge.lessonId] = {
      lessonId: challenge.lessonId,
      title: challenge.title,
      intro: challenge.intro,
      items,
      verified: 'tablebase',
    };
  }
  return { out, errors };
}

async function main() {
  const args = process.argv.slice(2);
  setTablebaseBackend(args.includes('--remote') ? 'remote' : 'local');
  try {
    const files = readdirSync(SPECS_DIR).filter((name) => name.endsWith('.mjs')).sort();
    const results = [];
    for (const file of files) {
      const spec = (await import(pathToFileURL(resolve(SPECS_DIR, file)).href)).default;
      results.push(await buildCourse(spec));
    }
    const errors = results.flatMap((r) => r.errors);
    if (errors.length) {
      console.error(`Lesson challenge verification failed:\n  - ${errors.join('\n  - ')}`);
      process.exitCode = 1;
    } else {
      mkdirSync(OUT_DIR, { recursive: true });
      for (const { out } of results) {
        const path = resolve(OUT_DIR, `${out.courseId}.json`);
        writeFileSync(path, `${JSON.stringify(out, null, 2)}\n`);
        const count = Object.values(out.challenges).reduce((n, c) => n + c.items.length, 0);
        console.log(`Wrote ${path} (${Object.keys(out.challenges).length} challenges, ${count} items, all verified)`);
      }
    }
  } finally {
    saveTbCache();
    quitTablebase();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
