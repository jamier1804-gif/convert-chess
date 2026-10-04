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
    name: 'Build the Square',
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
    name: 'Remember the Double Step',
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
    name: 'Opposition — White to Move',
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
  // Distant Opposition: Level 4. One seamless lesson built from several
  // distinct, non-contiguous starting positions (a bare K+P vs K setup, a
  // practical pawn ending, and a reserve-tempo wing-pawn setup) chained via
  // `sequenceIds` below so the learner never sees a Level 4a/4b/4c select
  // screen — see src/routes/courses/[courseId]/[lineId]/learn/+page.svelte's
  // sequence-mode branch and src/lib/courses/types.ts. Each entry is still
  // an independent, chess.js-validated mini-game; only the UI stitches them
  // into one continuous level.
  //
  // NOTE on content fidelity: the reference video's final setup (kings
  // e1/e8, pawns b4/h4 vs b5/h5) leaves the wing pawns fully locked — chess.js
  // confirms zero legal pawn moves from that exact FEN, which contradicts
  // the lesson's own "use a reserve pawn tempo" teaching point. Black's wing
  // pawns are shifted back one rank (b6/h6) here so a genuine spare tempo
  // (b4-b5 or h4-h5) exists once the kings converge.
  {
    id: 'distant-opposition-intro',
    name: 'Distant Opposition',
    techniqueSummary: 'Use distant opposition to force the enemy king to give way.',
    distinctnessNote: 'Bare king-and-pawn setup introducing distant opposition: the kings start off any shared line and the approach itself turns the distant relationship into direct opposition.',
    startFen: '8/8/8/3kp3/8/8/8/4K3 w - - 0 1',
    expectedResult: 'draw',
    moves: ['e1d2', 'd5d4', 'd2e2', 'd4e4'],
    coachText: {
      1: 'Welcome to Distant Opposition. The kings don’t need to be next to each other for opposition to matter. From a distance, the same geometry decides who gets pushed back. Think in lines: when kings face each other on the same file, rank, or diagonal with the correct spacing, distant opposition can become direct opposition as they approach. Approach carefully, keeping that idea in mind. Play Kd2.',
      3: 'Black comes closer. Meet the king instead of running away. Play Ke2.',
    },
    completionText: 'Now the kings are in direct opposition — the distant geometry has turned into the familiar close-up version. Distant opposition is about preserving the same relationship before the kings meet: if you can force your opponent to move first, their king must give ground. Same line. Correct spacing. Make them move first.',
    variants: [],
  },
  {
    id: 'distant-opposition-practical',
    name: 'Distant Opposition',
    techniqueSummary: 'Use distant opposition to force the enemy king to give way.',
    distinctnessNote: 'Adds a pawn for each side so the same approach now decides who reaches the key squares in a real pawn ending, not just an abstract king drill.',
    startFen: '8/8/4p3/3k4/5P2/8/8/2K5 w - - 0 1',
    expectedResult: 'draw',
    moves: ['c1d2', 'd5e4', 'd2e2'],
    coachText: {
      1: 'Now both sides have a pawn. Your king still has the same job: approach in a way that keeps the enemy king from taking the important squares. Play Kd2.',
      3: 'Don’t chase the pawn — meet the king. In king-and-pawn endings, king position usually matters more than rushing a pawn move. Play Ke2.',
    },
    completionText: 'Opposition decides who enters first. Chasing the pawn here would have let Black’s king claim the key squares instead.',
    variants: [],
  },
  {
    id: 'distant-opposition-dont-waste-tempo',
    name: 'Distant Opposition',
    techniqueSummary: 'Use distant opposition to force the enemy king to give way.',
    distinctnessNote: 'Kings now stand two apart on the same file with White to move and a pawn available to push — isolates the single recognition point that the king move, not the pawn push, is what matters here.',
    startFen: '8/8/4p3/8/4kP2/8/4K3/8 w - - 0 1',
    expectedResult: 'draw',
    moves: ['e2d2'],
    acceptedMoves: { 1: ['e2d2', 'e2f2', 'e2f1', 'e2e1', 'e2d1'] },
    coachText: {
      1: 'The kings are close now. Keep the opposition principle in your head: your king move determines who gets pushed aside. Do not autopilot the pawn — when kings are this close, opposition comes first. Play Kd2.',
    },
    completionText: 'Do not autopilot the pawn. When kings are this close, opposition comes first.',
    variants: [],
  },
  {
    id: 'distant-opposition-approach',
    name: 'Distant Opposition',
    techniqueSummary: 'Use distant opposition to force the enemy king to give way.',
    distinctnessNote: 'Reserve-tempo setup: wing pawns on both sides are still mobile, so the kings can converge on the center files first, exactly as in the practical setups above.',
    startFen: '4k3/8/1p5p/8/1P5P/8/8/4K3 w - - 0 1',
    expectedResult: 'win',
    moves: ['e1f2', 'e8f7', 'f2f3', 'f7f6', 'f3f4'],
    coachText: {
      1: 'The kings are far apart. Head toward the center while keeping the kings aligned. Play Kf2.',
      3: 'Play Kf3.',
      5: 'The kings are converging. From here, one spare pawn move can completely change who is forced to move the king. Play Kf4.',
    },
    completionText: 'Watch what happens next: a spare pawn move is about to change who has to move their king.',
    variants: [],
  },
  {
    id: 'distant-opposition-reserve-tempo',
    name: 'Distant Opposition',
    techniqueSummary: 'Use distant opposition to force the enemy king to give way.',
    distinctnessNote: 'Continues directly from the previous scene’s final position (Black to move) to teach spending a reserve pawn tempo instead of conceding the opposition with the king.',
    startFen: '8/8/1p3k1p/8/1P3K1P/8/8/8 b - - 5 3',
    expectedResult: 'win',
    moves: ['f6e6', 'b4b5', 'e6d6', 'f4e4'],
    acceptedMoves: { 2: ['b4b5', 'h4h5'] },
    coachText: {
      2: 'If moving your king would give up the opposition, use a pawn move instead — that’s a reserve tempo. Your king wants to stay exactly where it is; a harmless pawn move on the other wing passes the move back to Black. Play b5.',
      4: 'Exactly — you changed whose turn it is without giving up your king position. That’s why spare pawn moves matter in opposition endings. Now convert distant opposition into direct opposition: make Black’s king be the one that has to step aside. Play Ke4.',
    },
    completionText: 'That’s the whole point: distant opposition lets you arrive at direct opposition on your terms.',
    variants: [],
  },
  {
    id: 'distant-opposition-final-exercise',
    name: 'Distant Opposition',
    techniqueSummary: 'Use distant opposition to force the enemy king to give way.',
    distinctnessNote: 'Replays the full reserve-tempo setup from the start, unguided, as the level’s integrated final exercise: approach, take the opposition, and recognise the reserve-tempo moment without prompts.',
    startFen: '4k3/8/1p5p/8/1P5P/8/8/4K3 w - - 0 1',
    expectedResult: 'win',
    moves: ['e1f2', 'e8f7', 'f2f3', 'f7f6', 'f3f4', 'f6e6', 'b4b5', 'e6d6', 'f4e4', 'd6d7'],
    acceptedMoves: { 7: ['b4b5', 'h4h5'] },
    coachText: {
      1: 'Use distant opposition and your spare pawn moves to win the king battle. Play Kf2.',
      3: 'Play Kf3.',
      5: 'Play Kf4.',
      7: 'Play b5.',
      9: 'Play Ke4.',
    },
    completionText: 'Opposition works from far away too. Keep the kings aligned, preserve the right spacing, and use spare pawn moves when you need to pass the move back. If you control who has to move the king first, you control the ending. From here the rest of the pawn ending is straightforward with the same ideas.',
    variants: [],
  },
];

const DISTANT_OPPOSITION_SEQUENCE = [
  'distant-opposition-intro',
  'distant-opposition-practical',
  'distant-opposition-dont-waste-tempo',
  'distant-opposition-approach',
  'distant-opposition-reserve-tempo',
  'distant-opposition-final-exercise',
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
        acceptedMoves: spec.acceptedMoves?.[ply] ?? [uci],
        ...(spec.coachText[ply] ? { coachText: spec.coachText[ply] } : {}),
      } : {}),
    };
  });

  if (spec.terminal === 'stalemate' && !game.isStalemate()) {
    throw new Error(`${spec.id}: supplied line does not finish in stalemate`);
  }

  const sideToMove = spec.startFen.split(' ')[1] === 'b' ? 'black' : 'white';
  return {
    id: spec.id,
    name: spec.name,
    techniqueSummary: spec.techniqueSummary,
    distinctnessNote: spec.distinctnessNote,
    startFen: spec.startFen,
    sideToMove,
    expectedResult: spec.expectedResult,
    mainLine,
    planCheckpoints: [],
    completionText: spec.completionText,
    variants: (spec.variants ?? []).map(([fen, transform], index) => ({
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
  learnLineIds: specs.map((spec) => spec.id).filter((id) => !DISTANT_OPPOSITION_SEQUENCE.includes(id) || id === DISTANT_OPPOSITION_SEQUENCE[0]),
  sequenceLineIds: DISTANT_OPPOSITION_SEQUENCE,
  completionTitle: 'Distant Opposition Complete!',
  lines: specs.map(buildLine),
};

writeCourseJson('static/courses/pawn-endgame-fundamentals.json', course);
process.stdout.write(`wrote ${course.lines.length} Pawn Endgame Fundamentals levels\n`);
