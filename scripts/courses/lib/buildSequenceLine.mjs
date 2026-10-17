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

// Highlights visualise concepts on empty squares: a piece is already visible,
// so a highlight never sits under one. It must not repeat the square a green
// arrow already points to, and a step has at most MAX_SQUARES of them.
const MAX_SQUARES = 3;

// Overlays name real squares and colours, and follow the highlight rules
// above, or the build fails.
function checkVisuals(id, ply, visuals, fenBefore) {
  const board = new Chess(fenBefore);
  const fail = (message) => { throw new Error(`${id}: ply ${ply}: ${message}`); };
  for (const arrow of visuals.arrows ?? []) {
    if (!SQUARE.test(arrow.from) || !SQUARE.test(arrow.to) || !COLORS.has(arrow.color)) fail(`bad arrow ${JSON.stringify(arrow)}`);
  }
  const greenDests = new Set((visuals.arrows ?? []).filter((arrow) => arrow.color === 'green').map((arrow) => arrow.to));
  const squares = visuals.squares ?? [];
  if (squares.length > MAX_SQUARES) fail(`${squares.length} highlighted squares; at most ${MAX_SQUARES}`);
  for (const item of squares) {
    if (!SQUARE.test(item.square) || !COLORS.has(item.color)) fail(`bad square ${JSON.stringify(item)}`);
    if (board.get(item.square)) fail(`highlights ${item.square}, which has a piece on it; highlight empty squares only`);
    if (greenDests.has(item.square)) fail(`highlights ${item.square}, which the green arrow already points to`);
  }
  return visuals;
}

export function buildSequenceLine(spec) {
  const legality = validateGeneratedPosition(spec.startFen);
  if (!legality.valid) throw new Error(`${spec.id}: illegal starting position (${legality.reasons.join(', ')})`);

  const learnerSide = spec.learnerSide;
  const game = new Chess(spec.startFen);
  const mainLine = spec.moves.map((uci, index) => {
    // Repetition and the fifty-move rule are claimable draws, so a lesson may
    // play through them; only a position the board ends stops the line.
    if (game.isCheckmate() || game.isStalemate() || game.isInsufficientMaterial()) throw new Error(`${spec.id}: line continues after the game ended at ply ${index + 1}`);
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
        ...(spec.visuals?.[ply] ? { visuals: checkVisuals(spec.id, ply, spec.visuals[ply], fenBefore) } : {}),
        ...(spec.refutations?.[ply] ? { refutations: spec.refutations[ply] } : {}),
        ...(spec.betterMoves?.[ply] ? { betterMoves: spec.betterMoves[ply] } : {}),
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
    ...(spec.opponentMistakes ? { opponentMistakes: spec.opponentMistakes } : {}),
    ...(spec.practiceEligible ? { practiceEligible: true } : {}),
    variants: [],
  };
}
