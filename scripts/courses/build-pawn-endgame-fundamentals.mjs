#!/usr/bin/env node

// Deterministic Pawn Endgame Fundamentals course builder. The first two
// positions were previously verified against the local Syzygy tablebase in
// build-square-of-the-pawn.mjs; later user-supplied PGNs are replayed move by
// move and checked for their claimed terminal result before being written.

import { Chess } from 'chess.js';
import { writeCourseJson } from './output.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';

const specs = [
  {
    id: 'rule-of-the-square-box',
    name: 'Level 1 — Build the Square',
    techniqueSummary: 'Picture the pawn’s square, watch it shrink after every push, and see an outside king lose the race.',
    distinctnessNote: 'Introduces the complete square overlay with an obviously distant king, then carries the pawn all the way to a queen.',
    startFen: 'k7/8/8/7P/8/8/8/K7 w - - 0 1',
    expectedResult: 'win',
    moves: ['h5h6', 'a8b7', 'h6h7', 'b7c6', 'h7h8q'],
    coachText: {
      1: 'Welcome to Pawn Endgame Fundamentals. The rule of the square tells you whether a king can catch a passed pawn without calculating the whole race. Gold shows the box from the pawn to promotion. If the defending king can step inside it, the pawn can be caught. Black’s king is outside, so run. Play h6.',
      3: 'The gold box shrinks as the pawn advances. Black’s king moves closer but is still outside, so it cannot catch up. Play h7.',
      5: 'The box is now only two squares wide. Black’s king is still outside it, so the pawn promotes safely. Play h8=Q.',
    },
    completionText: 'Outside the square means the king cannot catch the pawn. Rebuild the box after every push: as the pawn gets closer to promotion, the box shrinks with it.',
    variants: [
      ['7k/8/8/P7/8/8/8/7K w - - 0 1', 'mirror-files'],
      ['1k6/8/8/7P/8/8/8/K7 w - - 0 1', 'nudge-bk-1,0'],
      ['8/k7/8/7P/8/8/8/K7 w - - 0 1', 'nudge-bk-0,-1'],
    ],
  },
  {
    id: 'rule-of-the-square-double-step',
    name: 'Level 2 — Remember the Double Step',
    techniqueSummary: 'A pawn on its starting square may move two squares at once, so build the box using one fewer move to promotion.',
    distinctnessNote: 'In this tablebase-verified position g2-g4 is the only winning first move; g2-g3 merely draws, isolating the starting double-step as the deciding tempo.',
    startFen: 'K7/8/8/8/k7/8/6P1/8 w - - 0 1',
    expectedResult: 'win',
    moves: ['g2g4', 'a4b5', 'g4g5', 'b5c5', 'g5g6', 'c5d4', 'g6g7', 'd4e3', 'g7g8q'],
    coachText: {
      1: 'A pawn that has not moved can advance two squares on its first move. Factor that into the box: the pawn needs one fewer move to promote than its rank suggests. The one-square push only draws here, but the double step wins. Play g4.',
      3: 'The opening double step gained a full tempo. Black’s king is still outside the gold box, so keep running. Play g5.',
      5: 'Each push shrinks the box again. Black keeps chasing, but it still cannot enter in time. Play g6.',
      7: 'The pawn is one move from promotion and the king remains outside the final box. Play g7.',
      9: 'The two-square first move kept the pawn ahead for the entire race. Finish the lesson by promoting. Play g8=Q.',
    },
    completionText: 'When a pawn is still on its starting square, remember its two-square first move. Count that as one move when you build the square—the pawn may be one tempo faster than it looks.',
    variants: [
      ['1K6/8/8/8/1k6/8/7P/8 w - - 0 1', 'shift-files-+1'],
      ['7K/8/8/8/7k/8/1P6/8 w - - 0 1', 'mirror-files'],
      ['K7/8/8/k7/8/8/6P1/8 w - - 0 1', 'nudge-bk-0,1'],
    ],
  },
  {
    id: 'opposition-white-to-move',
    name: 'Level 3 — Opposition — White to Move',
    techniqueSummary: 'With White to move, Black can answer every king advance by taking the opposition and hold the draw.',
    distinctnessNote: 'User-supplied opposition line in which accurate defence funnels White into a final stalemate despite the advanced pawn.',
    startFen: '8/5k2/8/5K2/5P2/8/8/8 w - - 0 1',
    expectedResult: 'draw',
    terminal: 'stalemate',
    moves: ['f5g5', 'f7g7', 'f4f5', 'g7f7', 'f5f6', 'f7f8', 'g5g6', 'f8g8', 'f6f7', 'g8f8', 'g6f6'],
    coachText: {
      1: 'White has to move first, allowing Black to answer the king’s approach and take the opposition. Begin the attempt by stepping closer. Play Kg5.',
      3: 'Advance the pawn while the kings remain locked in their opposition battle. Play f5.',
      5: 'Keep pushing, but notice that Black’s king continues to meet White’s king from the key file. Play f6.',
      7: 'Bring the king forward to support the pawn. Black still has the defensive opposition. Play Kg6.',
      9: 'Push with check and force Black back in front of the pawn. Play f7+.',
      11: 'White cannot make progress without giving Black a move. This final king step produces stalemate and confirms the draw. Play Kf6.',
    },
    completionText: 'Draw. Because White moved first, Black could keep answering with the opposition. The final position is stalemate: Black is not in check but has no legal move.',
    variants: [],
  },
];

function buildLine(spec) {
  const legality = validateGeneratedPosition(spec.startFen);
  if (!legality.valid) throw new Error(`${spec.id}: illegal starting position (${legality.reasons.join(', ')})`);

  const game = new Chess(spec.startFen);
  const mainLine = spec.moves.map((uci, index) => {
    if (game.isGameOver()) throw new Error(`${spec.id}: line continues after the game ended`);
    const fenBefore = game.fen();
    const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    if (!move) throw new Error(`${spec.id}: illegal move ${uci}`);
    const ply = index + 1;
    const mover = move.color === 'w' ? 'white' : 'black';
    return {
      ply,
      mover,
      moveSan: move.san,
      moveUci: uci,
      fenBefore,
      fenAfter: game.fen(),
      ...(mover === 'white' ? {
        acceptedMoves: [uci],
        coachText: spec.coachText[ply],
      } : {}),
    };
  });

  if (spec.terminal === 'stalemate' && !game.isStalemate()) {
    throw new Error(`${spec.id}: supplied line does not finish in stalemate`);
  }

  return {
    id: spec.id,
    name: spec.name,
    techniqueSummary: spec.techniqueSummary,
    distinctnessNote: spec.distinctnessNote,
    startFen: spec.startFen,
    sideToMove: 'white',
    expectedResult: spec.expectedResult,
    mainLine,
    planCheckpoints: [],
    completionText: spec.completionText,
    variants: spec.variants.map(([fen, transform], index) => ({
      id: `${spec.id}-variant-${index + 1}`,
      fen,
      sideToMove: 'white',
      expectedResult: spec.expectedResult,
      transform,
    })),
  };
}

const course = {
  id: 'pawn-endgame-fundamentals',
  trackId: 'pawn-endgames',
  title: 'Pawn Endgame Fundamentals',
  description: 'The core rules for judging pawn races, winning with the king, and promoting a passed pawn.',
  learnLineIds: specs.map((spec) => spec.id),
  lines: specs.map(buildLine),
};

writeCourseJson('static/courses/pawn-endgame-fundamentals.json', course);
process.stdout.write(`wrote ${course.lines.length} Pawn Endgame Fundamentals levels\n`);
