// Tablebase gate for lesson scenes. A course brief can claim anything ("g3
// fails", "Black would have won"); this checks every claim the scene data
// makes against the tablebase and rejects the build when one is false.
//
// What a scene's data claims, and what is checked:
//   - its result               -> computed from the tablebase, never declared
//   - each teaching move       -> keeps the scene's result (lesson scenes),
//                                 unless the pre-move result is already a
//                                 loss for the learner, in which case the
//                                 curated move list is taken on trust (every
//                                 losing move is not a meaningful accept set)
//   - each opponent reply      -> keeps the result (the opponent never
//                                 blunders), unless the ply is listed in
//                                 `opponentMistakes` as a named, result-
//                                 changing exception
//   - each refuted move        -> is strictly worse than the teaching move, and
//                                 its shown reply keeps that worse result
//   - an experiment scene      -> at least one learner move really throws
//                                 something away; a test move that keeps the
//                                 result accepts the whole keep-set (it
//                                 "works too"), and a test move that drops
//                                 the result requires a betterMoves note on
//                                 every other result-keeping move
//   - each betterMoves entry   -> keeps the pre-move result and is strictly
//                                 better than the teaching move
//   - keyMoves plies           -> the teaching move is the ONLY move that keeps
//                                 the result, so a prompt may ask the learner
//                                 to "find the move"
//   - curated acceptedMoves    -> (spec.acceptedMoves) every curated move must
//                                 itself keep the result; the output is the
//                                 curated moves in their given order, followed
//                                 by the rest of the tablebase keep-set
// It also returns the complete set of result-preserving learner moves, which
// replaces any hand-written acceptedMoves.
//
// verifyScene/verifyScenes check a scene end to end, from its startFen. Some
// scenes start from an 8+ piece position the tablebase cannot probe at all;
// for those, verifySceneTail/verifySceneTails check only the tail of the
// line, from the first step whose fenBefore has dropped to <=7 pieces, using
// the same claims above. requireExpectedResults checks that every
// non-gated scene still declares an expectedResult, except for an explicit
// allowlist of positions still unsettled between the engine and tablebase.

import { Chess } from 'chess.js';
import { tablebase } from './tablebase.mjs';

const RANK = { loss: 0, draw: 1, win: 2 };
const invert = (result) => ({ win: 'loss', loss: 'win', draw: 'draw' }[result]);

// Scenes that have no settled expectedResult yet (see requireExpectedResults).
export const UNSETTLED_SCENES = ['pawn-breakthroughs-6'];

// cursed-win / blessed-loss only win or lose if the 50-move rule is ignored.
function normalize(category) {
  if (category === 'win' || category === 'loss' || category === 'draw') return category;
  if (category === 'cursed-win' || category === 'blessed-loss') return 'draw';
  throw new Error(`unexpected tablebase category: ${category}`);
}

function pieceCount(fen) {
  return fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;
}

// Result with best play, from the learner's point of view.
export async function resultOf(fen, learnerSide) {
  const game = new Chess(fen);
  const toMove = game.turn() === 'w' ? 'white' : 'black';
  if (game.isCheckmate()) return toMove === learnerSide ? 'loss' : 'win';
  if (game.isStalemate() || game.isInsufficientMaterial()) return 'draw';
  if (pieceCount(fen) > 7) throw new Error(`position has more than 7 pieces, the tablebase cannot verify it: ${fen}`);
  const entry = await tablebase(fen);
  if (!entry?.category) throw new Error(`tablebase lookup failed for ${fen}`);
  const forMover = normalize(entry.category);
  return toMove === learnerSide ? forMover : invert(forMover);
}

// Result after each legal move from fen, from the learner's point of view.
export async function moveResults(fen, learnerSide) {
  const game = new Chess(fen);
  const results = new Map();
  for (const move of game.moves({ verbose: true })) {
    const uci = move.from + move.to + (move.promotion ?? '');
    const child = new Chess(fen);
    child.move(move);
    results.set(uci, await resultOf(child.fen(), learnerSide));
  }
  return results;
}

// The only allowed exception to "a scripted reply must not change the
// result": spec.opponentMistakes names the ply and SAN of a scripted
// opponent move that knowingly throws its own result away. Validates the
// annotation itself (ply is an opponent step, SAN matches, the move really
// changes the result) and marks `ply` as seen in `unseenMistakes`. Returns
// whether this ply's result change is accounted for.
function checkMistakeAnnotation(spec, step, isLearner, before, after, fail, unseenMistakes) {
  const mistakeSan = spec.opponentMistakes?.[step.ply];
  if (mistakeSan === undefined) return false;
  unseenMistakes.delete(step.ply);
  if (isLearner) {
    fail(`ply ${step.ply}: opponentMistakes names ${mistakeSan}, but ply ${step.ply} is a learner move`);
    return false;
  }
  if (mistakeSan !== step.moveSan) {
    fail(`ply ${step.ply}: opponentMistakes names ${mistakeSan}, but the scripted move is ${step.moveSan}`);
    return false;
  }
  if (after === before) {
    fail(`ply ${step.ply}: opponentMistakes names ${step.moveSan}, but it does not change the result (stale annotation)`);
    return false;
  }
  return true;
}

// Accepted-move computation, plus betterMoves/refutations validation, for
// one learner step. Shared by verifyScene and verifySceneTail.
async function checkLearnerStep(spec, step, role, learnerSide, before, after, results, fail) {
  let accepted;
  if (before === 'loss') {
    // "Every losing move" is not a meaningful accept set; keep the curated list on trust.
    accepted = role === 'lesson' ? (spec.acceptedMoves?.[step.ply] ?? [step.moveUci]) : [step.moveUci];
    for (const uci of accepted) {
      if (!results.has(uci)) fail(`ply ${step.ply}: accepted move ${uci} is illegal`);
    }
  } else if (role === 'lesson') {
    if (after !== before) fail(`ply ${step.ply}: teaching move ${step.moveSan} changes the result from ${before} to ${after}`);
    const keeping = [...results].filter(([, result]) => result === before).map(([uci]) => uci);
    const curated = spec.acceptedMoves?.[step.ply];
    if (curated) {
      for (const uci of curated) {
        const result = results.get(uci);
        if (result !== before) fail(`ply ${step.ply}: curated accepted move ${uci} gives ${result ?? 'an illegal move'}, not the ${before} it should keep`);
      }
      accepted = [...curated, ...keeping.filter((uci) => !curated.includes(uci))];
    } else {
      accepted = keeping;
    }
    if (spec.keyMoves?.includes(step.ply) && !(keeping.length === 1 && keeping[0] === step.moveUci)) {
      fail(`ply ${step.ply}: ${step.moveSan} is marked as the key move, but these moves also keep the ${before}: ${keeping.filter((uci) => uci !== step.moveUci).join(', ') || '(none; the teaching move does not keep it)'}`);
    }
  } else {
    // An experiment scene names one move to test. If it keeps the result,
    // every other result-keeping move works too, and the UI asks for the
    // test move again; if it drops the result, every other result-keeping
    // move needs a betterMoves note explaining why the tested move fails.
    const keeping = [...results].filter(([, result]) => result === before).map(([uci]) => uci);
    if (after === before) {
      accepted = [step.moveUci, ...keeping.filter((uci) => uci !== step.moveUci)];
    } else {
      accepted = [step.moveUci];
      for (const uci of keeping) {
        if (uci === step.moveUci) continue;
        if (!step.betterMoves?.[uci]) fail(`ply ${step.ply}: experiment test move ${step.moveSan} drops the ${before}, but result-keeping move ${uci} has no betterMoves note`);
      }
    }
  }

  for (const uci of Object.keys(step.betterMoves ?? {})) {
    if (!results.has(uci)) { fail(`ply ${step.ply}: better move ${uci} is illegal`); continue; }
    const kept = results.get(uci);
    if (kept !== before) fail(`ply ${step.ply}: better move ${uci} gives ${kept}, but it should keep the pre-move result ${before}`);
    if (RANK[kept] <= RANK[after]) fail(`ply ${step.ply}: better move ${uci} gives ${kept}, which is not strictly better than the teaching move's ${after}`);
  }

  for (const [uci, refutation] of Object.entries(step.refutations ?? {})) {
    if (!results.has(uci)) { fail(`ply ${step.ply}: refuted move ${uci} is illegal`); continue; }
    const refuted = results.get(uci);
    if (RANK[refuted] >= RANK[after]) fail(`ply ${step.ply}: refuted move ${uci} gives ${refuted}, which is not worse than the teaching move's ${after}`);
    const reply = typeof refutation === 'object' ? refutation.reply : undefined;
    if (reply) {
      const game = new Chess(step.fenBefore);
      game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      const replyMove = game.move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] });
      if (!replyMove) { fail(`ply ${step.ply}: refutation reply ${reply} after ${uci} is illegal`); continue; }
      const punished = await resultOf(game.fen(), learnerSide);
      if (punished !== refuted) fail(`ply ${step.ply}: refutation reply ${reply} after ${uci} gives ${punished}, but the refuted move should leave ${refuted}`);
    }
  }

  return accepted;
}

export async function verifyScene(spec, line) {
  const learnerSide = spec.learnerSide;
  const role = spec.sceneRole ?? 'lesson';
  const errors = [];
  const fail = (message) => errors.push(`${spec.id}: ${message}`);
  const acceptedMoves = {};
  const hasOpponentMistake = !!spec.opponentMistakes && Object.keys(spec.opponentMistakes).length > 0;
  if (hasOpponentMistake && !spec.completionText) fail('opponentMistakes requires a non-empty completionText');
  const unseenMistakes = new Set(Object.keys(spec.opponentMistakes ?? {}).map(Number));

  const start = await resultOf(spec.startFen, learnerSide);
  let dropped = false;

  for (const step of line.mainLine) {
    const before = await resultOf(step.fenBefore, learnerSide);
    const after = await resultOf(step.fenAfter, learnerSide);
    const isLearner = step.mover === learnerSide;
    const mistakeHandled = checkMistakeAnnotation(spec, step, isLearner, before, after, fail, unseenMistakes);

    if (!isLearner) {
      if (!mistakeHandled && after !== before) fail(`ply ${step.ply}: scripted reply ${step.moveSan} changes the result from ${before} to ${after}; the opponent must not blunder`);
      continue;
    }

    const results = await moveResults(step.fenBefore, learnerSide);
    if (RANK[after] < RANK[before]) dropped = true;
    acceptedMoves[step.ply] = await checkLearnerStep(spec, step, role, learnerSide, before, after, results, fail);
  }

  for (const ply of unseenMistakes) fail(`opponentMistakes: no step at ply ${ply}`);

  const final = await resultOf(line.mainLine.at(-1)?.fenAfter ?? spec.startFen, learnerSide);
  if (role === 'experiment' && !dropped) fail('experiment scene never throws anything away; its "failure" is not real');
  if (role === 'lesson' && !hasOpponentMistake && final !== start) fail(`lesson scene starts as a ${start} but ends as a ${final}`);

  const result = role === 'experiment' ? final : start;
  if (spec.expectedResult && spec.expectedResult !== result) {
    fail(`declares expectedResult ${spec.expectedResult}, but the tablebase gives ${result}`);
  }
  return { errors, result, acceptedMoves };
}

// Verify every scene and stamp the computed facts onto the built lines.
// Throws with every error at once, so one run shows all false claims.
export async function verifyScenes(pairs) {
  const errors = [];
  for (const { spec, line } of pairs) {
    const { errors: sceneErrors, result, acceptedMoves } = await verifyScene(spec, line);
    errors.push(...sceneErrors);
    line.expectedResult = result;
    line.verified = 'tablebase';
    for (const step of line.mainLine) {
      if (acceptedMoves[step.ply]) step.acceptedMoves = acceptedMoves[step.ply];
    }
  }
  if (errors.length) throw new Error(`tablebase verification failed:\n  - ${errors.join('\n  - ')}`);
}

// For a scene whose startFen has 8+ pieces (skipGate), check only the tail:
// every mainLine step whose fenBefore has dropped to <=7 pieces, with the
// same claims verifyScene checks. Steps that never drop to <=7 pieces keep
// whatever acceptedMoves the course author wrote. Does not touch
// expectedResult or verified — see verifySceneTails.
export async function verifySceneTail(spec, line) {
  const learnerSide = spec.learnerSide;
  const role = spec.sceneRole ?? 'lesson';
  const errors = [];
  const fail = (message) => errors.push(`${spec.id}: ${message}`);
  const acceptedMoves = {};
  const hasOpponentMistake = !!spec.opponentMistakes && Object.keys(spec.opponentMistakes).length > 0;
  if (hasOpponentMistake && !spec.completionText) fail('opponentMistakes requires a non-empty completionText');
  const unseenMistakes = new Set(Object.keys(spec.opponentMistakes ?? {}).map(Number));

  for (const step of line.mainLine) {
    if (pieceCount(step.fenBefore) > 7) continue;
    const before = await resultOf(step.fenBefore, learnerSide);
    const after = await resultOf(step.fenAfter, learnerSide);
    const isLearner = step.mover === learnerSide;
    const mistakeHandled = checkMistakeAnnotation(spec, step, isLearner, before, after, fail, unseenMistakes);

    if (isLearner) {
      const results = await moveResults(step.fenBefore, learnerSide);
      acceptedMoves[step.ply] = await checkLearnerStep(spec, step, role, learnerSide, before, after, results, fail);
      continue;
    }
    if (!mistakeHandled && after !== before) fail(`ply ${step.ply}: scripted reply ${step.moveSan} changes the result from ${before} to ${after}; the opponent must not blunder`);
  }

  for (const ply of unseenMistakes) fail(`opponentMistakes: no step at ply ${ply}`);

  const finalFen = line.mainLine.at(-1)?.fenAfter ?? spec.startFen;
  if (pieceCount(finalFen) <= 7 && !hasOpponentMistake && spec.expectedResult) {
    const final = await resultOf(finalFen, learnerSide);
    if (spec.expectedResult !== final) fail(`declares expectedResult ${spec.expectedResult}, but the tail's tablebase result is ${final}`);
  }

  return { errors, acceptedMoves };
}

// Run verifySceneTail on every pair and stamp acceptedMoves onto the steps
// it actually checked. Unlike verifyScenes, this never touches
// expectedResult or verified — a skipGate scene's start is beyond the
// tablebase, so neither fact can be computed end to end.
export async function verifySceneTails(pairs) {
  const errors = [];
  for (const { spec, line } of pairs) {
    const { errors: sceneErrors, acceptedMoves } = await verifySceneTail(spec, line);
    errors.push(...sceneErrors);
    for (const step of line.mainLine) {
      if (acceptedMoves[step.ply]) step.acceptedMoves = acceptedMoves[step.ply];
    }
  }
  if (errors.length) throw new Error(`tablebase tail verification failed:\n  - ${errors.join('\n  - ')}`);
}

// Every non-gated spec (the caller passes only skipGate/tail pairs) must
// declare expectedResult, except ids in `unsettled` — which must NOT declare
// one, so a stale allowlist entry is caught the moment it's resolved.
export function requireExpectedResults(pairs, { unsettled = [] } = {}) {
  const errors = [];
  for (const { spec } of pairs) {
    if (unsettled.includes(spec.id)) {
      if (spec.expectedResult) errors.push(`${spec.id}: is on the unsettled allowlist but declares expectedResult ${spec.expectedResult}`);
      continue;
    }
    if (!['win', 'draw', 'loss'].includes(spec.expectedResult)) {
      errors.push(`${spec.id}: must declare expectedResult (win/draw/loss); got ${JSON.stringify(spec.expectedResult)}`);
    }
  }
  if (errors.length) throw new Error(`expectedResult check failed:\n  - ${errors.join('\n  - ')}`);
}
