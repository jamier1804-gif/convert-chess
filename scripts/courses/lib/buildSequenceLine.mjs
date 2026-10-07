// Builds one Line of a chained multi-example lesson (sequenceId /
// sequenceIndex / sequenceCount, see Line in src/lib/courses/types.ts) from
// a compact spec: start FEN, UCI moves, coach text keyed by ply, and optional
// accepted moves and refutations for learner plies.

import { Chess } from 'chess.js';
import { validateGeneratedPosition } from './positionLegality.mjs';

// Each sentence sits in its own paragraph, as the Learn page renders them.
export const paragraphs = (...sentences) => sentences.join('\n\n');

const SQUARE = /^[a-h][1-8]$/;
const COLORS = new Set(['green', 'blue', 'red', 'yellow']);

// Overlays name real squares and colours, or the build fails.
function checkVisuals(id, ply, visuals) {
  for (const arrow of visuals.arrows ?? []) {
    if (!SQUARE.test(arrow.from) || !SQUARE.test(arrow.to) || !COLORS.has(arrow.color)) throw new Error(`${id}: bad arrow at ply ${ply}: ${JSON.stringify(arrow)}`);
  }
  for (const item of visuals.squares ?? []) {
    if (!SQUARE.test(item.square) || !COLORS.has(item.color)) throw new Error(`${id}: bad square at ply ${ply}: ${JSON.stringify(item)}`);
  }
  return visuals;
}

export function buildSequenceLine(spec) {
  const legality = validateGeneratedPosition(spec.startFen);
  if (!legality.valid) throw new Error(`${spec.id}: illegal starting position (${legality.reasons.join(', ')})`);

  const learnerSide = spec.learnerSide;
  const game = new Chess(spec.startFen);
  const mainLine = spec.moves.map((uci, index) => {
    if (game.isGameOver()) throw new Error(`${spec.id}: line continues after the game ended at ply ${index + 1}`);
    const fenBefore = game.fen();
    const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    if (!move) throw new Error(`${spec.id}: illegal move ${uci} at ply ${index + 1}`);
    const ply = index + 1;
    const mover = move.color === 'w' ? 'white' : 'black';
    return {
      ply,
      mover,
      moveSan: move.san,
      moveUci: uci,
      fenBefore,
      fenAfter: game.fen(),
      ...(mover === learnerSide ? {
        acceptedMoves: spec.acceptedMoves?.[ply] ?? [uci],
        coachText: spec.coachText[ply],
        // A prompt that asks for the move instead of naming it.
        ...(spec.coachPrompt?.[ply] ? { coachPrompt: spec.coachPrompt[ply] } : {}),
        ...(spec.hints?.[ply] ? { hints: spec.hints[ply] } : {}),
        ...(spec.visuals?.[ply] ? { visuals: checkVisuals(spec.id, ply, spec.visuals[ply]) } : {}),
        ...(spec.refutations?.[ply] ? { refutations: spec.refutations[ply] } : {}),
      } : {}),
    };
  });

  // Every learner ply needs its coach text.
  for (const step of mainLine) {
    if (step.mover === learnerSide && !step.coachText) throw new Error(`${spec.id}: no coach text for ply ${step.ply}`);
  }
  if (spec.expectedResult === 'draw' && spec.terminal === 'stalemate' && !game.isStalemate()) {
    throw new Error(`${spec.id}: supplied line does not finish in stalemate`);
  }

  return {
    id: spec.id,
    name: spec.name,
    techniqueSummary: spec.techniqueSummary,
    distinctnessNote: spec.distinctnessNote,
    startFen: spec.startFen,
    sideToMove: learnerSide,
    expectedResult: spec.expectedResult,
    mainLine,
    planCheckpoints: [],
    completionText: spec.completionText,
    sequenceId: spec.sequenceId,
    sequenceIndex: spec.sequenceIndex,
    sequenceCount: spec.sequenceCount,
    ...(spec.sceneRole ? { sceneRole: spec.sceneRole } : {}),
    ...(spec.practiceEligible ? { practiceEligible: true } : {}),
    variants: [],
  };
}
