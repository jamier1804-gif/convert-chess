// Shouldering: when two routes to your target are equally long, take the one
// that also blocks the other king's route.
//
// Anchor: a-pawn race (textbook). White: Kf7, a6; Black: Kb2, a7; White to
// move. Ke7 (the 7th-rank route) draws because Black's king walks up the
// centre to c7; Ke6 and Kd5 shoulder it away and win. Changed variable:
// Black's king one square further back, where the direct route also wins.
// Transfer: Kf4/f3 against Kh1/f7, where only Kg3, away from the target,
// wins. Real games: Westerinen–Smyslov, Szolnok 1975 (Ke3 draws, ending in
// stalemate) and Smirin–Anand, PCA Grand Prix 1994 (rapid; Kg2 draws).
// Every claim is checked by scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Use your king as a moving wall: choose the route that reaches your target and blocks the other king’s route at the same time.';
const ANCHOR = '8/p4K2/P7/8/8/8/1k6/8 w - - 0 1';

export const shoulderingScenes = [
  {
    id: 'shoulder-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: the 7th-rank route reaches a7, but Black’s king walks up the centre to c7 and traps White’s king.',
    startFen: ANCHOR,
    moves: ['f7e7', 'b2c3', 'e7d7', 'c3d4', 'd7c7', 'd4c5', 'c7b7', 'c5d6', 'b7a7', 'd6c7'],
    coachText: {
      1: paragraphs('Welcome to Shouldering.', 'Here you learn to use your king as a wall that pushes the other king onto a longer route.', 'Your target is the a7 pawn. Black wants its king on c7, to shut yours in.', 'The direct route runs along the 7th rank. Test it.', 'Play Ke7.'),
      3: paragraphs('Keep walking toward b7.', 'Play Kd7.'),
      5: paragraphs('Black’s king is coming straight up the centre.', 'Play Kc7.'),
      7: paragraphs('One more step to the pawn.', 'Play Kb7.'),
      9: paragraphs('Take the pawn.', 'Play Kxa7.'),
    },
    visuals: {
      1: { arrows: [{ from: 'f7', to: 'e7', color: 'green' }, { from: 'b2', to: 'c7', color: 'red' }], squares: [{ square: 'a7', color: 'yellow' }], note: 'Yellow is your target. Red is the route Black’s king wants.' },
      3: { arrows: [{ from: 'e7', to: 'd7', color: 'green' }], squares: [{ square: 'c3', color: 'red' }], note: 'Red is Black’s king, heading up the board.' },
      5: { arrows: [{ from: 'd7', to: 'c7', color: 'green' }], squares: [{ square: 'd4', color: 'red' }], note: 'Red is Black’s king in the centre.' },
      7: { arrows: [{ from: 'c7', to: 'b7', color: 'green' }], squares: [{ square: 'c7', color: 'red' }], note: 'Red is c7, the square Black’s king wants.' },
      9: { arrows: [{ from: 'b7', to: 'a7', color: 'green' }], squares: [{ square: 'c7', color: 'red' }], note: 'Red is c7: Black’s king will step in next.' },
    },
    completionText: paragraphs('A draw.', 'Black’s king reached c7, and your king is shut in on the edge.', 'Your route was short, but it did nothing to slow Black’s king down.'),
  },
  {
    id: 'shoulder-2',
    keyMoves: [1, 3],
    distinctnessNote: 'The fix: Ke6 and Kd5, an equally short route that keeps Black’s king out of the centre, so it arrives too late.',
    startFen: ANCHOR,
    moves: ['f7e6', 'b2c3', 'e6d5', 'c3b4', 'd5c6', 'b4a5', 'c6b7', 'a5b5', 'b7a7', 'b5c6', 'a7b8', 'c6b6', 'a6a7', 'b6a6', 'a7a8q'],
    coachText: {
      1: paragraphs('Same position.', 'There is another route to b7 that is just as short: e6, d5, c6, b7.', 'It runs through the centre, right where Black’s king wants to go.', 'This is the only winning move.', 'Play Ke6.'),
      3: paragraphs('Black’s king came to c3.', 'Kd5 takes c4 and d4 away from it, so it has to go round the edge.', 'This is the only winning move.', 'Play Kd5.'),
      5: paragraphs('Black’s king went round to b4.', 'Keep going, and keep it away from c5.', 'Play Kc6.'),
      7: paragraphs('Black’s king is on the edge, a step behind.', 'Play Kb7.'),
      9: paragraphs('Take the pawn.', 'Play Kxa7.'),
      11: paragraphs('Get out of the corner before Black’s king reaches c7.', 'Play Kb8.'),
      13: paragraphs('Your king guards a7. Push.', 'Play a7.'),
      15: paragraphs('Promote.', 'Play a8=Q+.'),
    },
    visuals: {
      1: { arrows: [{ from: 'f7', to: 'e6', color: 'green' }, { from: 'e6', to: 'd5', color: 'blue' }, { from: 'd5', to: 'c6', color: 'blue' }], squares: [{ square: 'a7', color: 'yellow' }], note: 'Blue is your route through the centre. Yellow is the target.' },
      3: { arrows: [{ from: 'e6', to: 'd5', color: 'green' }], squares: [{ square: 'c4', color: 'blue' }, { square: 'd4', color: 'blue' }], note: 'Blue shows the squares your king takes from Black’s king.' },
      5: { arrows: [{ from: 'd5', to: 'c6', color: 'green' }], squares: [{ square: 'c5', color: 'blue' }, { square: 'b5', color: 'blue' }], note: 'Blue shows squares your king still covers.' },
      7: { arrows: [{ from: 'c6', to: 'b7', color: 'green' }], squares: [{ square: 'a7', color: 'red' }], note: 'Red is the target, one step away.' },
      9: { arrows: [{ from: 'b7', to: 'a7', color: 'green' }], note: 'Green takes the pawn.' },
      11: { arrows: [{ from: 'a7', to: 'b8', color: 'green' }], squares: [{ square: 'c7', color: 'red' }], note: 'Red is c7, which Black’s king must not be allowed to use against you.' },
      13: { arrows: [{ from: 'a6', to: 'a7', color: 'green' }], squares: [{ square: 'b8', color: 'blue' }], note: 'Blue is your king, guarding the pawn’s path.' },
      15: { arrows: [{ from: 'a7', to: 'a8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        f7e7: { text: paragraphs('That is the route you tested.', 'Black’s king walks up the centre and reaches c7 in time.'), reply: 'b2c3' },
      },
    },
    completionText: paragraphs('You win.', 'Both routes were four moves long, but yours also blocked Black’s king.', 'Black had to go round the edge, and that cost the one move it needed.'),
  },
  {
    id: 'shoulder-3',
    practiceEligible: true,
    distinctnessNote: 'One variable changed: Black’s king starts on b1, one square further back, and the direct route also wins.',
    startFen: '8/p4K2/P7/8/8/8/8/1k6 w - - 0 1',
    moves: ['f7e7', 'b1c2', 'e7d7', 'c2d3', 'd7c7', 'd3c4', 'c7b7', 'c4b5', 'b7a7', 'b5c6', 'a7b8', 'c6b6', 'a6a7', 'b6a6', 'a7a8q'],
    coachText: {
      1: paragraphs('One thing changed: Black’s king starts on b1 instead of b2.', 'Count its route to c7: it is now one move longer.', 'That spare move means you do not need to block it. The direct route works this time.', 'Play Ke7.'),
      3: paragraphs('Keep walking toward b7.', 'Play Kd7.'),
      5: paragraphs('Black’s king is a step behind the last example.', 'Play Kc7.'),
      7: paragraphs('Reach the pawn first.', 'Play Kb7.'),
      9: paragraphs('Take the pawn.', 'Play Kxa7.'),
      11: paragraphs('Get out of the corner.', 'Play Kb8.'),
      13: paragraphs('Your king guards a7. Push.', 'Play a7.'),
      15: paragraphs('Promote.', 'Play a8=Q+.'),
    },
    visuals: {
      1: { arrows: [{ from: 'f7', to: 'e7', color: 'green' }, { from: 'b1', to: 'c7', color: 'red' }], squares: [{ square: 'b1', color: 'yellow' }], note: 'Yellow is Black’s king, one square further back. Red is its route.' },
      3: { arrows: [{ from: 'e7', to: 'd7', color: 'green' }], note: 'Green continues along the 7th rank.' },
      5: { arrows: [{ from: 'd7', to: 'c7', color: 'green' }], squares: [{ square: 'd3', color: 'red' }], note: 'Red is Black’s king, a step slower than before.' },
      7: { arrows: [{ from: 'c7', to: 'b7', color: 'green' }], squares: [{ square: 'a7', color: 'red' }], note: 'Red is the target.' },
      9: { arrows: [{ from: 'b7', to: 'a7', color: 'green' }], note: 'Green takes the pawn.' },
      11: { arrows: [{ from: 'a7', to: 'b8', color: 'green' }], squares: [{ square: 'c7', color: 'red' }], note: 'Red is c7, the square Black’s king was too slow to reach.' },
      13: { arrows: [{ from: 'a6', to: 'a7', color: 'green' }], squares: [{ square: 'b8', color: 'blue' }], note: 'Blue is your king, guarding the pawn’s path.' },
      15: { arrows: [{ from: 'a7', to: 'a8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    completionText: paragraphs('You win.', 'With a move to spare, either route works.', 'Shouldering matters when the race is close, so count the other king’s route before you choose yours.'),
  },
  {
    id: 'shoulder-4',
    practiceEligible: true,
    keyMoves: [1],
    distinctnessNote: 'Fresh position: every move toward the f7 target draws; Kg3, sideways and away from it, keeps Black’s king boxed in the corner.',
    startFen: '8/5p2/8/8/5K2/5P2/8/7k w - - 0 1',
    moves: ['f4g3', 'h1g1', 'f3f4', 'g1f1', 'f4f5', 'f1e2', 'g3f4', 'e2d3', 'f4e5', 'd3c4', 'e5f6', 'c4d5', 'f6f7', 'd5e5', 'f5f6', 'e5f5', 'f7g7', 'f5g5', 'f6f7', 'g5f5', 'f7f8q'],
    coachText: {
      1: paragraphs('A new position. Your target is the f7 pawn.', 'Black’s king is stuck in the corner, and it needs to get out toward the centre.', 'Every move toward f7 lets it out and only draws.', 'Step sideways instead, to keep it boxed in. This is the only winning move.', 'Play Kg3.'),
      3: paragraphs('Black’s king is still boxed in.', 'Now push your pawn, protected by your king.', 'Play f4.'),
      5: paragraphs('Keep pushing.', 'Play f5.'),
      7: paragraphs('Black’s king finally got out, but it is far from the action.', 'Now head for f7.', 'Play Kf4.'),
      9: paragraphs('Keep going.', 'Play Ke5.'),
      11: paragraphs('Attack the pawn.', 'Play Kf6.'),
      13: paragraphs('Take it.', 'Play Kxf7.'),
      15: paragraphs('Now run with your pawn.', 'Play f6.'),
      17: paragraphs('Your king covers the pawn’s path.', 'Play Kg7.'),
      19: paragraphs('Push.', 'Play f7.'),
      21: paragraphs('Promote.', 'Play f8=Q+.'),
    },
    visuals: {
      1: { arrows: [{ from: 'f4', to: 'g3', color: 'green' }], squares: [{ square: 'f2', color: 'blue' }, { square: 'g2', color: 'blue' }, { square: 'h2', color: 'blue' }, { square: 'f7', color: 'yellow' }], note: 'Blue shows the escape squares your king will cover. Yellow is your target.' },
      3: { arrows: [{ from: 'f3', to: 'f4', color: 'green' }], squares: [{ square: 'g1', color: 'red' }], note: 'Red is Black’s king, still near the corner.' },
      5: { arrows: [{ from: 'f4', to: 'f5', color: 'green' }], note: 'Green advances the pawn.' },
      7: { arrows: [{ from: 'g3', to: 'f4', color: 'green' }, { from: 'f4', to: 'f7', color: 'blue' }], squares: [{ square: 'e2', color: 'red' }], note: 'Blue is your route to f7. Red is Black’s king, far behind.' },
      9: { arrows: [{ from: 'f4', to: 'e5', color: 'green' }], note: 'Green heads for f7.' },
      11: { arrows: [{ from: 'e5', to: 'f6', color: 'green' }], squares: [{ square: 'f7', color: 'red' }], note: 'Red is the target.' },
      13: { arrows: [{ from: 'f6', to: 'f7', color: 'green' }], note: 'Green takes the pawn.' },
      15: { arrows: [{ from: 'f5', to: 'f6', color: 'green' }], note: 'Green advances the pawn.' },
      17: { arrows: [{ from: 'f7', to: 'g7', color: 'green' }], squares: [{ square: 'f8', color: 'blue' }], note: 'Blue is the promotion square your king covers.' },
      19: { arrows: [{ from: 'f6', to: 'f7', color: 'green' }], note: 'Green advances the pawn.' },
      21: { arrows: [{ from: 'f7', to: 'f8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        f4f5: { text: paragraphs('That heads for f7, but it lets Black’s king out of the corner.', 'It gets back in time, and the position is a draw.'), reply: 'h1g2' },
        f4e3: { text: paragraphs('Black’s king gets out of the corner.', 'Keep it boxed in instead.'), reply: 'h1g2' },
      },
    },
    completionText: paragraphs('You win.', 'Your first move went away from the target, but it kept Black’s king in the corner.', 'Sometimes the best route to your target starts by blocking the other king.'),
  },
  {
    id: 'shoulder-5',
    practiceEligible: true,
    keyMoves: [1, 3, 5, 7, 9],
    distinctnessNote: 'Real game: Westerinen–Smyslov, Szolnok 1975. Grabbing g3 lets Black’s king through; Ke3 blocks the route and the game ends in stalemate.',
    startFen: '8/8/8/4p3/8/2k3p1/4K1P1/8 w - - 10 63',
    moves: ['e2e3', 'c3c2', 'e3e2', 'e5e4', 'e2e1', 'c2d3', 'e1d1', 'e4e3', 'd1e1', 'e3e2'],
    coachText: {
      1: paragraphs('A real game: Westerinen against Smyslov, Szolnok 1975. You are White, a pawn down.', 'Black’s king wants to walk in through d3 and escort the e-pawn.', 'Going after the g3 pawn is the shortest route to a target, but it lets Black’s king through.', 'Block its route instead. This is the only drawing move.', 'Play Ke3.'),
      3: paragraphs('Black’s king is trying to go round.', 'Stay in its way. This is the only drawing move.', 'Play Ke2.'),
      5: paragraphs('Black pushed the e-pawn.', 'Keep your king in its path. This is the only drawing move.', 'Play Ke1.'),
      7: paragraphs('Black’s king reached d3.', 'Keep blocking. This is the only drawing move.', 'Play Kd1.'),
      9: paragraphs('Back in front of the pawn. This is the only drawing move.', 'Play Ke1.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e2', to: 'e3', color: 'green' }, { from: 'c3', to: 'd3', color: 'red' }], squares: [{ square: 'g3', color: 'yellow' }], note: 'Red is the route Black’s king wants. Yellow is the pawn you must ignore.' },
      3: { arrows: [{ from: 'e3', to: 'e2', color: 'green' }], squares: [{ square: 'd2', color: 'blue' }, { square: 'd1', color: 'blue' }], note: 'Blue shows squares your king keeps from Black’s king.' },
      5: { arrows: [{ from: 'e2', to: 'e1', color: 'green' }], squares: [{ square: 'e4', color: 'red' }], note: 'Red is the advancing pawn.' },
      7: { arrows: [{ from: 'e1', to: 'd1', color: 'green' }], squares: [{ square: 'd3', color: 'red' }], note: 'Red is Black’s king.' },
      9: { arrows: [{ from: 'd1', to: 'e1', color: 'green' }], squares: [{ square: 'e3', color: 'red' }], note: 'Red is the pawn, two steps from promotion.' },
    },
    refutations: {
      1: {
        e2f3: { text: paragraphs('You go after g3, but Black’s king walks in through d3.', 'The e-pawn then runs, and Black wins.'), reply: 'c3d3' },
      },
    },
    completionText: paragraphs('Black pushed e2, and it is stalemate.', 'Your king has no safe square and your g-pawn is blocked.', 'Westerinen held the draw by blocking Black’s king, not by chasing a pawn.'),
  },
  {
    id: 'shoulder-6',
    practiceEligible: true,
    keyMoves: [1],
    learnerSide: 'black',
    distinctnessNote: 'Real game: Smirin–Anand, PCA Grand Prix 1994 (rapid). Kg2 blocks White’s king from f1 and f2 while the h-pawn runs.',
    startFen: '8/8/8/5P2/7p/7k/8/4K3 b - - 0 76',
    moves: ['h3g2', 'f5f6', 'h4h3', 'f6f7', 'h3h2', 'f7f8q', 'h2h1q'],
    coachText: {
      1: paragraphs('A real game: Smirin against Anand, PCA Grand Prix 1994, a rapid event. You are Black.', 'White’s f-pawn will queen, so your h-pawn has to queen too.', 'White’s king wants to reach f1 or f2 to stop your pawn.', 'Kg2 covers both squares and clears the way for your pawn. This is the only drawing move.', 'Play Kg2.'),
      3: paragraphs('White’s king cannot get near your pawn.', 'Play h3.'),
      5: paragraphs('Keep pushing.', 'Play h2.'),
      7: paragraphs('White queened, and so do you, with check.', 'Play h1=Q+.'),
    },
    visuals: {
      1: { arrows: [{ from: 'h3', to: 'g2', color: 'green' }], squares: [{ square: 'f1', color: 'blue' }, { square: 'f2', color: 'blue' }], note: 'Blue shows the squares your king takes from White’s king.' },
      3: { arrows: [{ from: 'h4', to: 'h3', color: 'green' }], note: 'Green advances your pawn.' },
      5: { arrows: [{ from: 'h3', to: 'h2', color: 'green' }], note: 'Green advances your pawn.' },
      7: { arrows: [{ from: 'h2', to: 'h1', color: 'green' }], note: 'Green promotes your pawn.' },
    },
    completionText: paragraphs('Both sides have a queen, and it is a draw.', 'Anand did not chase the f-pawn. He blocked White’s king and let his own pawn run.'),
  },
].map((scene, index, all) => ({
  name: 'Shouldering',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'shoulder-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
