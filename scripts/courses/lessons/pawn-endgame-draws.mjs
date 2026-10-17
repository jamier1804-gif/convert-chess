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

const SUMMARY = 'Keep your king ahead of the pawn, face the attacking king, and never let it past.';
const BACK_RANK = '8/8/8/8/4k3/4p3/4K3/8 w - - 0 1';
const meetSquares = [{ square: 'd1', color: 'blue' }, { square: 'f1', color: 'blue' }];

export const pawnEndgameDrawsScenes = [
  {
    id: 'pawn-draws-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: Kd1 lets Black’s king follow to d3; after ...e2 it is White’s move, the king is pushed away and the pawn queens.',
    startFen: BACK_RANK,
    moves: ['e2d1', 'e4d3', 'd1e1', 'e3e2', 'e1f2', 'd3d2', 'f2g3', 'e2e1q'],
    betterMoves: {
      1: {
        e2e1: paragraphs('Ke1 is the only move that keeps the draw.', 'We will play it in example 3.', 'Test Kd1 first. Play Kd1.'),
      },
    },
    coachText: {
      1: paragraphs('Welcome to Drawing King and Pawn Endings.', 'An extra pawn does not always win.', 'If the defending king gets in front of the pawn, the result should be a draw.', 'You are White, defending, and your king is in front of Black’s pawn.', 'But the pawn is about to push your king back to the first rank, and there the exact square matters.', 'You have three choices: d1, e1 and f1. Two of them lose.', 'Test d1 first.', 'Play Kd1.'),
      3: paragraphs('Black’s king followed you straight to d3.', 'Now it stands beside its pawn, ready to support it.', 'Get back in front of the pawn.', 'Play Ke1.'),
      5: paragraphs('Here is the problem.', 'The kings are lined up with your king in front of the pawn, but it is your move.', 'Every square except f2 is covered, so your king has to step aside.', 'Play Kf2.'),
      7: paragraphs('Black’s king took d2, right beside the queening square.', 'Nothing can stop the pawn now.', 'Play Kg3.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e2', to: 'd1', color: 'green' }], squares: [{ square: 'e1', color: 'yellow' }], note: 'Yellow is the square right in front of the pawn.' },
      3: { arrows: [{ from: 'd1', to: 'e1', color: 'green' }], squares: [{ square: 'e2', color: 'red' }], note: 'Red is where the pawn goes next.' },
      5: { arrows: [{ from: 'e1', to: 'f2', color: 'green' }], squares: [{ square: 'd2', color: 'red' }], note: 'Red is d2: Black’s king steps there next and guards the queening square.' },
      7: { arrows: [{ from: 'f2', to: 'g3', color: 'green' }], squares: [{ square: 'e1', color: 'red' }], note: 'Red is the promotion square.' },
    },
    completionText: paragraphs('Black queens and wins.', 'After d1, Black’s king simply followed you to d3.', 'When the kings lined up in front of the pawn, it was your move, so your king had to give way.', 'In this position, whoever has to move when the kings line up loses the fight.'),
  },
  {
    id: 'pawn-draws-2',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: Kf1 is the mirror image. Black follows to f3, White has to move after ...e2, and the pawn queens.',
    startFen: BACK_RANK,
    moves: ['e2f1', 'e4f3', 'f1e1', 'e3e2', 'e1d2', 'f3f2', 'd2d3', 'e2e1q'],
    betterMoves: {
      1: {
        e2e1: paragraphs('Ke1 is the only move that keeps the draw.', 'We will play it in example 3.', 'First, test Kf1 to see the same problem on the other side. Play Kf1.'),
      },
    },
    coachText: {
      1: paragraphs('Same position.', 'Going to f1 is the mirror image of d1.', 'Test it to see the same problem on the other side.', 'Play Kf1.'),
      3: paragraphs('Black’s king followed you to f3, on the same side.', 'Get back in front of the pawn.', 'Play Ke1.'),
      5: paragraphs('The kings are lined up again, and again it is your move.', 'Every square except d2 is covered, so your king has to step aside.', 'Play Kd2.'),
      7: paragraphs('Black’s king took f2 and guards the queening square.', 'Play Kd3.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e2', to: 'f1', color: 'green' }], squares: [{ square: 'e1', color: 'yellow' }], note: 'Yellow is the square right in front of the pawn.' },
      3: { arrows: [{ from: 'f1', to: 'e1', color: 'green' }], squares: [{ square: 'e2', color: 'red' }], note: 'Red is where the pawn goes next.' },
      5: { arrows: [{ from: 'e1', to: 'd2', color: 'green' }], squares: [{ square: 'f2', color: 'red' }], note: 'Red is f2: Black’s king steps there next and guards the queening square.' },
      7: { arrows: [{ from: 'd2', to: 'd3', color: 'green' }], squares: [{ square: 'e1', color: 'red' }], note: 'Red is the promotion square.' },
    },
    completionText: paragraphs('Black queens and wins.', 'It is the same story on the other side: Black followed your king and left you to move.', 'So the corner squares d1 and f1 both lose.', 'That leaves the centre.'),
  },
  {
    id: 'pawn-draws-3',
    keyMoves: [1],
    distinctnessNote: 'The fix: Ke1, the centre square. White meets ...Kd3 with Kd1, and after ...e2+ Ke1 it is Black to move: ...Ke3 is stalemate.',
    startFen: BACK_RANK,
    moves: ['e2e1', 'e4d3', 'e1d1', 'e3e2', 'd1e1', 'd3e3'],
    coachText: {
      1: paragraphs('Same position.', 'Go to the centre square, right in front of the pawn.', 'From e1 you can meet Black’s king whichever side it chooses: d1 if it goes to d3, f1 if it goes to f3.', 'Face the other king head-on, so it can never get ahead of the pawn and push yours aside.', 'This is the only drawing move.', 'Play Ke1.'),
      3: paragraphs('Black’s king went to d3.', 'Meet it: step across to d1, so the kings face each other.', 'Play Kd1.'),
      5: paragraphs('Black pushed with check.', 'Step back in front of the pawn.', 'The kings are now lined up exactly as in the losing lines, but this time it is Black who has to move.', 'Play Ke1.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e2', to: 'e1', color: 'green' }], squares: meetSquares, note: 'Blue shows where you can meet Black’s king.' },
      3: { arrows: [{ from: 'e1', to: 'd1', color: 'green' }] },
      5: { arrows: [{ from: 'd1', to: 'e1', color: 'green' }] },
    },
    refutations: {
      1: {
        e2d1: { text: paragraphs('You tested this already.', 'Black’s king follows to d3, the kings line up with you to move, and your king gets pushed aside.'), reply: 'e4d3' },
        e2f1: { text: paragraphs('You tested this already.', 'Black’s king follows to f3, the kings line up with you to move, and your king gets pushed aside.'), reply: 'e4f3' },
      },
    },
    completionText: paragraphs('Stalemate: a draw.', 'To keep its pawn, Black’s king had to stay beside it, and that left your king with no legal move, but not in check.', 'Meet the attacking king, and make the attacker be the one who has to move when the kings line up.'),
  },
  {
    id: 'pawn-draws-4',
    practiceEligible: true,
    keyMoves: [1],
    distinctnessNote: 'Black refuses to commit: White shuttles between e1 and e2 until Black’s king goes to f3, then meets it on f1, and ...Ke3 is stalemate.',
    startFen: BACK_RANK,
    moves: ['e2e1', 'e4d4', 'e1e2', 'd4e4', 'e2e1', 'e4f4', 'e1e2', 'f4e4', 'e2e1', 'e4f3', 'e1f1', 'e3e2', 'f1e1', 'f3e3'],
    coachText: {
      1: paragraphs('Same position.', 'This time Black will not commit to a side straight away, so watch what it does.', 'Start the same way.', 'Play Ke1.'),
      3: paragraphs('Black stepped back to d4 instead of choosing a side.', 'Do not stay stuck on the back rank: when you have room, use it.', 'Come back up to e2.', 'Play Ke2.'),
      5: paragraphs('Back to the very first position.', 'You already know the answer: the centre square.', 'Play Ke1.'),
      7: paragraphs('Black stepped back again, this time to f4.', 'Shuttle back up and wait.', 'Play Ke2.'),
      9: paragraphs('The same position for the third time.', 'You could claim a draw by repetition here, but keep going to see Black’s last try.', 'Play Ke1.'),
      11: paragraphs('Black finally committed: f3.', 'Meet it on the same side.', 'Play Kf1.'),
      13: paragraphs('Black pushed with check.', 'Step back in front of the pawn: the kings line up with Black to move.', 'Play Ke1.'),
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
    completionText: paragraphs('Stalemate again: a draw.', 'Shuttle between e1 and e2 while Black’s king makes up its mind.', 'The moment it commits to d3 or f3, meet it on d1 or f1.'),
  },
  {
    id: 'pawn-draws-5',
    practiceEligible: true,
    keyMoves: [7],
    distinctnessNote: 'Example 2: the pawn is one rank further back. White stays on the second rank, meets the king, gets in front of the pawn, and transposes to Example 1.',
    startFen: '8/8/8/4k3/4p3/4K3/8/8 w - - 0 1',
    moves: ['e3e2', 'e5d4', 'e2d2', 'e4e3', 'd2e2', 'd4e4', 'e2e1', 'e4d3', 'e1d1', 'e3e2', 'd1e1', 'd3e3'],
    coachText: {
      1: paragraphs('A new position: the pawn is one rank further back.', 'You are not on the back rank yet, so you have more room and the defence is easier.', 'Stay on the second rank: d2, e2 and f2 all hold.', 'Your job is to stop Black’s king getting in front of its pawn.', 'Play Ke2.'),
      3: paragraphs('Black’s king went to d4, heading for e3, in front of its pawn.', 'Meet it on the same side, so it cannot get there.', 'Play Kd2.'),
      5: paragraphs('Black pushed the pawn with check.', 'Get directly in front of it.', 'Play Ke2.'),
      7: paragraphs('Black’s king came round to e4.', 'This is the first position of the course again.', 'You know the answer: not the corners, the centre square.', 'This is the only drawing move.', 'Play Ke1.'),
      9: paragraphs('Black’s king went to d3.', 'Meet it.', 'Play Kd1.'),
      11: paragraphs('Black pushed with check.', 'Back in front of the pawn, with Black to move.', 'Play Ke1.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e3', to: 'e2', color: 'green' }], squares: [{ square: 'd2', color: 'blue' }, { square: 'f2', color: 'blue' }], note: 'Blue shows the other second-rank squares that also hold.' },
      3: { arrows: [{ from: 'e2', to: 'd2', color: 'green' }], squares: [{ square: 'e3', color: 'red' }], note: 'Red is e3, in front of the pawn, where Black’s king wants to go.' },
      5: { arrows: [{ from: 'd2', to: 'e2', color: 'green' }] },
      7: { arrows: [{ from: 'e2', to: 'e1', color: 'green' }], squares: meetSquares, note: 'Blue shows where you can meet Black’s king.' },
      9: { arrows: [{ from: 'e1', to: 'd1', color: 'green' }] },
      11: { arrows: [{ from: 'd1', to: 'e1', color: 'green' }] },
    },
    completionText: paragraphs('Stalemate: a draw.', 'With the pawn further back, the second rank gave you room.', 'Once you were pushed to the back rank, you were in the first position and used the centre square.', 'Keep ahead of the pawn, face the king, and never let the attacker get in front.'),
  },
  {
    id: 'pawn-draws-6',
    keyMoves: [1, 3, 5],
    distinctnessNote: 'Real game, Carlsen–Ding Liren, Norway Chess 2019: the same technique on the g-file. Kg2 gets in front of the pawn, Kg1 takes the centre square, Kh1 meets the king.',
    startFen: '8/8/8/8/7k/5Kp1/8/8 w - - 4 58',
    moves: ['f3g2', 'h4g4', 'g2g1', 'g4h3', 'g1h1', 'g3g2', 'h1g1', 'h3g3'],
    coachText: {
      1: paragraphs('A real game: Carlsen against Ding Liren, Norway Chess 2019.', 'You are Carlsen, with White, and Black has the extra g-pawn.', 'First, the rule: get your king in front of the pawn.', 'This is the only drawing move.', 'Play Kg2.'),
      3: paragraphs('This is the first position of the course, moved over to the g-file.', 'Use the centre square, right in front of the pawn: from g1 you can meet Black’s king on either side, f1 if it goes to f3, h1 if it goes to h3.', 'This is the only drawing move.', 'Play Kg1.'),
      5: paragraphs('Black’s king went to h3.', 'Meet it on h1, so the kings face each other.', 'This is the only drawing move.', 'Play Kh1.'),
      7: paragraphs('Black pushed with check.', 'Step back in front of the pawn: the kings line up with Black to move.', 'Play Kg1.'),
    },
    visuals: {
      1: { arrows: [{ from: 'f3', to: 'g2', color: 'green' }] },
      3: { arrows: [{ from: 'g2', to: 'g1', color: 'green' }], squares: [{ square: 'f1', color: 'blue' }, { square: 'h1', color: 'blue' }], note: 'Blue shows where you can meet Black’s king.' },
      5: { arrows: [{ from: 'g1', to: 'h1', color: 'green' }] },
      7: { arrows: [{ from: 'h1', to: 'g1', color: 'green' }] },
    },
    completionText: paragraphs('Stalemate: a draw.', 'The players agreed a draw after the pawn reached g2, because this stalemate was coming.', 'Carlsen used exactly the method from this course: get in front of the pawn, take the centre square, and meet the king.'),
  },
].map((scene, index, all) => ({
  name: 'Drawing King and Pawn Endings',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'pawn-draws-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
