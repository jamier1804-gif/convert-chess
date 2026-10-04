#!/usr/bin/env node

// Distant Opposition: one seamless course built from several distinct,
// non-contiguous starting positions (a bare K+P vs K setup, a practical
// pawn ending, and a reserve-tempo wing-pawn setup) chained together via
// Course.sequenceLineIds so the learner never sees a Level 1/2/3 select
// screen — see src/routes/courses/[courseId]/[lineId]/learn/+page.svelte's
// sequence-mode branch and src/lib/courses/types.ts. Each Line below is
// still an independent, chess.js-validated mini-game; only the UI stitches
// them into one continuous lesson.
//
// NOTE on content fidelity: the reference video's final setup (kings
// e1/e8, pawns b4/h4 vs b5/h5) leaves the wing pawns fully locked —
// chess.js confirms zero legal pawn moves from that exact FEN, which
// contradicts the lesson's own "use a reserve pawn tempo" teaching point.
// Black's wing pawns are shifted back one rank (b6/h6) here so a genuine
// spare tempo (b4-b5 or h4-h5) exists once the kings converge. Everything
// else (king squares, pawn files, teaching structure) matches the brief.

import { Chess } from 'chess.js';
import { writeCourseJson } from './output.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';

const specs = [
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
  },
  {
    id: 'distant-opposition-final-exercise',
    name: 'Distant Opposition',
    techniqueSummary: 'Use distant opposition to force the enemy king to give way.',
    distinctnessNote: 'Replays the full reserve-tempo setup from the start, unguided, as the course’s integrated final exercise: approach, take the opposition, and recognise the reserve-tempo moment without prompts.',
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
    if (!move) throw new Error(`${spec.id}: illegal move ${uci} from ${fenBefore}`);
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

  return {
    id: spec.id,
    name: spec.name,
    techniqueSummary: spec.techniqueSummary,
    distinctnessNote: spec.distinctnessNote,
    startFen: spec.startFen,
    sideToMove: spec.startFen.split(' ')[1] === 'b' ? 'black' : 'white',
    expectedResult: spec.expectedResult,
    mainLine,
    planCheckpoints: [],
    completionText: spec.completionText,
    variants: [],
  };
}

const lines = specs.map(buildLine);

const course = {
  id: 'distant-opposition',
  trackId: 'pawn-endgames',
  title: 'Distant Opposition',
  description: 'Learn how to control king-and-pawn endings by taking the opposition from a distance.',
  learnLineIds: ['distant-opposition-intro'],
  sequenceLineIds: specs.map((s) => s.id),
  completionTitle: 'Distant Opposition Complete!',
  lines,
};

writeCourseJson(new URL('../../static/courses/distant-opposition.json', import.meta.url).pathname, course);
console.log(`Wrote distant-opposition.json with ${lines.length} chained scenes, ${lines.reduce((sum, l) => sum + l.mainLine.filter((s) => s.mover === 'white').length, 0)} total learner moves.`);
