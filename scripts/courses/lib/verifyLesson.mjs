// Tablebase gate for lesson scenes. A course brief can claim anything ("g3
// fails", "Black would have won"); this checks every claim the scene data
// makes against the tablebase and rejects the build when one is false.
//
// What a scene's data claims, and what is checked:
//   - its result               -> computed from the tablebase, never declared
//   - each teaching move       -> keeps the scene's result (lesson scenes)
//   - each opponent reply      -> keeps the result (the opponent never blunders)
//   - each refuted move        -> is strictly worse than the teaching move, and
//                                 its shown reply keeps that worse result
//   - an experiment scene      -> at least one learner move really throws
//                                 something away
//   - each betterMoves entry   -> keeps the pre-move result and is strictly
//                                 better than the teaching move
//   - keyMoves plies           -> the teaching move is the ONLY move that keeps
//                                 the result, so a prompt may ask the learner
//                                 to "find the move"
// It also returns the complete set of result-preserving learner moves, which
// replaces any hand-written acceptedMoves.

import { Chess } from 'chess.js';
import { tablebase } from './tablebase.mjs';

const RANK = { loss: 0, draw: 1, win: 2 };
const invert = (result) => ({ win: 'loss', loss: 'win', draw: 'draw' }[result]);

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

export async function verifyScene(spec, line) {
  const learnerSide = spec.learnerSide;
  const role = spec.sceneRole ?? 'lesson';
  const errors = [];
  const fail = (message) => errors.push(`${spec.id}: ${message}`);
  const acceptedMoves = {};

  const start = await resultOf(spec.startFen, learnerSide);
  let dropped = false;

  for (const step of line.mainLine) {
    const before = await resultOf(step.fenBefore, learnerSide);
    const after = await resultOf(step.fenAfter, learnerSide);
    const isLearner = step.mover === learnerSide;

    if (!isLearner) {
      if (after !== before) fail(`ply ${step.ply}: scripted reply ${step.moveSan} changes the result from ${before} to ${after}; the opponent must not blunder`);
      continue;
    }

    const results = await moveResults(step.fenBefore, learnerSide);
    if (RANK[after] < RANK[before]) dropped = true;

    if (role === 'lesson') {
      if (after !== before) fail(`ply ${step.ply}: teaching move ${step.moveSan} changes the result from ${before} to ${after}`);
      const keeping = [...results].filter(([, result]) => result === before).map(([uci]) => uci);
      acceptedMoves[step.ply] = keeping;
      if (spec.keyMoves?.includes(step.ply) && !(keeping.length === 1 && keeping[0] === step.moveUci)) {
        fail(`ply ${step.ply}: ${step.moveSan} is marked as the key move, but these moves also keep the ${before}: ${keeping.filter((uci) => uci !== step.moveUci).join(', ') || '(none; the teaching move does not keep it)'}`);
      }
    } else {
      // An experiment asks the learner to test one named move.
      acceptedMoves[step.ply] = [step.moveUci];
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
  }

  const final = await resultOf(line.mainLine.at(-1)?.fenAfter ?? spec.startFen, learnerSide);
  if (role === 'experiment' && !dropped) fail('experiment scene never throws anything away; its "failure" is not real');
  if (role === 'lesson' && final !== start) fail(`lesson scene starts as a ${start} but ends as a ${final}`);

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
