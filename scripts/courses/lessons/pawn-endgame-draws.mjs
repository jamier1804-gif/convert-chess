// Pawn Endgame Draws: defending against an extra pawn. If the defending king
// is in front of the pawn, the game should be a draw: stay in front of the
// pawn, meet the attacking king, and do not let it get in front.
//
// Follows a video lesson, line for line, as supplied by the course author.
// Example 1 (White Ke2; Black Ke4, e3; White to move): Kd1? and Kf1? lose,
// Ke1! draws by meeting the king, and when Black manoeuvres White shuttles
// between e1 and e2. Example 2 (White Ke3; Black Ke5, e4): White uses the
// second rank, meets the king, and transposes to Example 1. Last: the real
// game Carlsen–Ding Liren, Norway Chess 2019, the same technique on the
// g-file.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Stay in front of the pawn, meet the attacking king, and do not let it get in front.';
const BACK_RANK = '8/8/8/8/4k3/4p3/4K3/8 w - - 0 1';
const meetSquares = [{ square: 'd1', color: 'blue' }, { square: 'f1', color: 'blue' }];

export const pawnEndgameDrawsScenes = [
  {
    id: 'pawn-draws-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: Kd1 lets Black’s king follow to d3; after ...e2 it is White’s move, the king is pushed away and the pawn queens.',
    startFen: BACK_RANK,
    moves: ['e2d1', 'e4d3', 'd1e1', 'e3e2', 'e1f2', 'd3d2', 'f2g3', 'e2e1q'],
    coachText: {
      1: paragraphs('Welcome to Pawn Endgame Draws.', 'An extra pawn does not always win: if the defending king is in front of the pawn, the game should be a draw.', 'You are White, defending. Your king has to step back to the first rank.', 'You have three choices: d1, e1 and f1. Two lose and one draws.', 'Test d1 first.', 'Play Kd1.'),
      3: paragraphs('Black’s king followed you to d3.', 'Get back in front of the pawn.', 'Play Ke1.'),
      5: paragraphs('Your king is in front of the pawn, but it is your move.', 'You have to step away.', 'Play Kf2.'),
      7: paragraphs('Black’s king guards the queening square.', 'Play Kg3.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e2', to: 'd1', color: 'green' }], squares: [{ square: 'e1', color: 'yellow' }], note: 'Yellow is the square right in front of the pawn.' },
      3: { arrows: [{ from: 'd1', to: 'e1', color: 'green' }], squares: [{ square: 'e2', color: 'red' }], note: 'Red is where the pawn goes next.' },
      5: { arrows: [{ from: 'e1', to: 'f2', color: 'green' }], squares: [{ square: 'd2', color: 'red' }], note: 'Red is d2: Black’s king steps there next and guards the queening square.' },
      7: { arrows: [{ from: 'f2', to: 'g3', color: 'green' }], squares: [{ square: 'e1', color: 'red' }], note: 'Red is the promotion square.' },
    },
    completionText: paragraphs('Black queens and wins.', 'After d1, Black’s king followed to d3, and when the kings lined up it was your move.'),
  },
  {
    id: 'pawn-draws-2',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: Kf1 is the mirror image. Black follows to f3, White has to move after ...e2, and the pawn queens.',
    startFen: BACK_RANK,
    moves: ['e2f1', 'e4f3', 'f1e1', 'e3e2', 'e1d2', 'f3f2', 'd2d3', 'e2e1q'],
    coachText: {
      1: paragraphs('Same position.', 'Now test the mirror move.', 'Play Kf1.'),
      3: paragraphs('Black’s king followed you to f3.', 'Get back in front of the pawn.', 'Play Ke1.'),
      5: paragraphs('Your move again, so you have to step away.', 'Play Kd2.'),
      7: paragraphs('Black’s king guards the queening square.', 'Play Kd3.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e2', to: 'f1', color: 'green' }], squares: [{ square: 'e1', color: 'yellow' }], note: 'Yellow is the square right in front of the pawn.' },
      3: { arrows: [{ from: 'f1', to: 'e1', color: 'green' }], squares: [{ square: 'e2', color: 'red' }], note: 'Red is where the pawn goes next.' },
      5: { arrows: [{ from: 'e1', to: 'd2', color: 'green' }], squares: [{ square: 'f2', color: 'red' }], note: 'Red is f2: Black’s king steps there next and guards the queening square.' },
      7: { arrows: [{ from: 'd2', to: 'd3', color: 'green' }], squares: [{ square: 'e1', color: 'red' }], note: 'Red is the promotion square.' },
    },
    completionText: paragraphs('Black queens and wins.', 'The same thing on the other side: Black followed your king and left you to move.'),
  },
  {
    id: 'pawn-draws-3',
    keyMoves: [1],
    distinctnessNote: 'The fix: Ke1, the centre square. White meets ...Kd3 with Kd1, and after ...e2+ Ke1 it is Black to move: ...Ke3 is stalemate.',
    startFen: BACK_RANK,
    moves: ['e2e1', 'e4d3', 'e1d1', 'e3e2', 'd1e1', 'd3e3'],
    coachText: {
      1: paragraphs('Same position.', 'Go to the centre square: from e1 you can meet Black’s king on whichever side it chooses.', 'This is the only drawing move.', 'Play Ke1.'),
      3: paragraphs('Black’s king went to d3.', 'Meet it.', 'Play Kd1.'),
      5: paragraphs('Black pushed with check.', 'Step back in front of the pawn. This time it is Black who has to move.', 'Play Ke1.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e2', to: 'e1', color: 'green' }], squares: meetSquares, note: 'Blue shows where you can meet Black’s king.' },
      3: { arrows: [{ from: 'e1', to: 'd1', color: 'green' }] },
      5: { arrows: [{ from: 'd1', to: 'e1', color: 'green' }] },
    },
    refutations: {
      1: {
        e2d1: { text: paragraphs('You tested this already.', 'Black’s king follows to d3, and you end up having to move.'), reply: 'e4d3' },
        e2f1: { text: paragraphs('You tested this already.', 'Black’s king follows to f3, and you end up having to move.'), reply: 'e4f3' },
      },
    },
    completionText: paragraphs('Stalemate: a draw.', 'Black’s king stayed with the pawn, and you have no legal move but are not in check.', 'Meet the attacking king, and make the attacker be the one who has to move.'),
  },
  {
    id: 'pawn-draws-4',
    practiceEligible: true,
    keyMoves: [1],
    distinctnessNote: 'Black refuses to commit: White shuttles between e1 and e2 until Black’s king goes to f3, then meets it on f1, and ...Ke3 is stalemate.',
    startFen: BACK_RANK,
    moves: ['e2e1', 'e4d4', 'e1e2', 'd4e4', 'e2e1', 'e4f4', 'e1e2', 'f4e4', 'e2e1', 'e4f3', 'e1f1', 'e3e2', 'f1e1', 'f3e3'],
    coachText: {
      1: paragraphs('Same position. This time Black will not commit straight away.', 'Play Ke1.'),
      3: paragraphs('Black stepped back to d4.', 'Do not stay stuck on the back rank: come back up.', 'Play Ke2.'),
      5: paragraphs('Back to the first position. Go to the centre square again.', 'Play Ke1.'),
      7: paragraphs('Black stepped back again. Shuttle back up.', 'Play Ke2.'),
      9: paragraphs('Same position again.', 'Play Ke1.'),
      11: paragraphs('Black committed to f3.', 'Meet it.', 'Play Kf1.'),
      13: paragraphs('Black pushed with check.', 'Step back in front of the pawn, with Black to move.', 'Play Ke1.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e2', to: 'e1', color: 'green' }], squares: meetSquares, note: 'Blue shows where you can meet Black’s king.' },
      3: { arrows: [{ from: 'e1', to: 'e2', color: 'green' }] },
      5: { arrows: [{ from: 'e2', to: 'e1', color: 'green' }], squares: meetSquares, note: 'Blue shows where you can meet Black’s king.' },
      7: { arrows: [{ from: 'e1', to: 'e2', color: 'green' }] },
      9: { arrows: [{ from: 'e2', to: 'e1', color: 'green' }] },
      11: { arrows: [{ from: 'e1', to: 'f1', color: 'green' }] },
      13: { arrows: [{ from: 'f1', to: 'e1', color: 'green' }] },
    },
    completionText: paragraphs('Stalemate again: a draw.', 'Shuttle between e1 and e2 until Black’s king commits to d3 or f3, then meet it on d1 or f1.'),
  },
  {
    id: 'pawn-draws-5',
    practiceEligible: true,
    keyMoves: [7],
    distinctnessNote: 'Example 2: the pawn is one rank further back. White stays on the second rank, meets the king, gets in front of the pawn, and transposes to Example 1.',
    startFen: '8/8/8/4k3/4p3/4K3/8/8 w - - 0 1',
    moves: ['e3e2', 'e5d4', 'e2d2', 'e4e3', 'd2e2', 'd4e4', 'e2e1', 'e4d3', 'e1d1', 'e3e2', 'd1e1', 'd3e3'],
    coachText: {
      1: paragraphs('A new position: the pawn is one rank further back.', 'You have more room, so stay on the second rank: d2, e2 and f2 all hold.', 'Play Ke2.'),
      3: paragraphs('Black’s king went to d4.', 'Meet it, so it cannot get in front of the pawn.', 'Play Kd2.'),
      5: paragraphs('Black pushed with check.', 'Get directly in front of the pawn.', 'Play Ke2.'),
      7: paragraphs('This is the first position again.', 'You know the answer: the centre square. This is the only drawing move.', 'Play Ke1.'),
      9: paragraphs('Black’s king went to d3.', 'Meet it.', 'Play Kd1.'),
      11: paragraphs('Back in front of the pawn, with Black to move.', 'Play Ke1.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e3', to: 'e2', color: 'green' }], squares: [{ square: 'd2', color: 'blue' }, { square: 'f2', color: 'blue' }], note: 'Blue shows the other second-rank squares that also hold.' },
      3: { arrows: [{ from: 'e2', to: 'd2', color: 'green' }], squares: [{ square: 'e3', color: 'red' }], note: 'Red is e3, in front of the pawn, where Black’s king wants to go.' },
      5: { arrows: [{ from: 'd2', to: 'e2', color: 'green' }] },
      7: { arrows: [{ from: 'e2', to: 'e1', color: 'green' }], squares: meetSquares, note: 'Blue shows where you can meet Black’s king.' },
      9: { arrows: [{ from: 'e1', to: 'd1', color: 'green' }] },
      11: { arrows: [{ from: 'd1', to: 'e1', color: 'green' }] },
    },
    completionText: paragraphs('Stalemate: a draw.', 'With the pawn further back, you used the second rank, then reached the first position and knew the answer.', 'Stay in front of the pawn, meet the king, and do not let the attacking king get in front.'),
  },
  {
    id: 'pawn-draws-6',
    keyMoves: [1, 3, 5],
    distinctnessNote: 'Real game, Carlsen–Ding Liren, Norway Chess 2019: the same technique on the g-file. Kg2 gets in front of the pawn, Kg1 takes the centre square, Kh1 meets the king.',
    startFen: '8/8/8/8/7k/5Kp1/8/8 w - - 4 58',
    moves: ['f3g2', 'h4g4', 'g2g1', 'g4h3', 'g1h1', 'g3g2', 'h1g1', 'h3g3'],
    coachText: {
      1: paragraphs('A real game: Carlsen against Ding Liren, Norway Chess 2019.', 'You are Carlsen, with White. Black has the extra pawn.', 'Get your king in front of the pawn. This is the only drawing move.', 'Play Kg2.'),
      3: paragraphs('This is the first position of the course, moved over to the g-file.', 'Use the centre square: from g1 you can meet Black’s king on either side. This is the only drawing move.', 'Play Kg1.'),
      5: paragraphs('Black’s king went to h3.', 'Meet it. This is the only drawing move.', 'Play Kh1.'),
      7: paragraphs('Black pushed with check.', 'Step back in front of the pawn, with Black to move.', 'Play Kg1.'),
    },
    visuals: {
      1: { arrows: [{ from: 'f3', to: 'g2', color: 'green' }], squares: [{ square: 'g3', color: 'red' }], note: 'Red is the pawn you have to stop.' },
      3: { arrows: [{ from: 'g2', to: 'g1', color: 'green' }], squares: [{ square: 'f1', color: 'blue' }, { square: 'h1', color: 'blue' }], note: 'Blue shows where you can meet Black’s king.' },
      5: { arrows: [{ from: 'g1', to: 'h1', color: 'green' }] },
      7: { arrows: [{ from: 'h1', to: 'g1', color: 'green' }] },
    },
    completionText: paragraphs('Stalemate: a draw.', 'In the game, the players agreed a draw after Black’s pawn reached g2; this stalemate is why.', 'Carlsen used the technique from this course: the centre square first, then meet the king.'),
  },
].map((scene, index, all) => ({
  name: 'Pawn Endgame Draws',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'pawn-draws-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
