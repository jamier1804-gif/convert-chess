// Shouldering: use your king as a wall. Kings can never stand side by side,
// so stepping into the other king's path forces it to take the long way.
//
// Anchor (textbook): White Kc6, a4; Black Kd8, d6; White to move. Grabbing
// d6 draws, running with a5 draws; only Kb7, sideways and away from the free
// pawn, wins by shutting Black's king out of c7 and c8. Changed variable:
// Black's king one square further away, so running also wins. Real games:
// Westerinen–Smyslov, Szolnok 1975 (Ke3 draws, ending in stalemate) and
// Smirin–Anand, PCA Grand Prix 1994 (rapid; Kg2 draws). Every claim is
// checked by scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Use your king as a wall: step into the other king’s path so it has to take the long way round.';
const ANCHOR = '3k4/8/2Kp4/8/P7/8/8/8 w - - 0 1';

export const shoulderingScenes = [
  {
    id: 'shoulder-check-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: grabbing the d6 pawn lets Black’s king slip across to the a-pawn, and the position is a draw.',
    startFen: ANCHOR,
    moves: ['c6d6', 'd8c8', 'a4a5', 'c8b7', 'a5a6', 'b7a6'],
    coachText: {
      1: paragraphs('Welcome to Shouldering.', 'Kings can never stand next to each other, so your king can block the other king’s path like a wall.', 'You want to queen your a-pawn. Black’s king wants to cross to the queenside and stop it.', 'The natural move is to grab the free pawn. Test it.', 'Play Kxd6.'),
      3: paragraphs('Black’s king slipped through to c8.', 'Run with the pawn.', 'Play a5.'),
      5: paragraphs('Black’s king is in front of the pawn.', 'Play a6+.'),
    },
    visuals: {
      1: { arrows: [{ from: 'c6', to: 'd6', color: 'green' }, { from: 'd8', to: 'b7', color: 'red' }], squares: [{ square: 'a4', color: 'yellow' }], note: 'Yellow is your pawn. Red is the route Black’s king wants.' },
      3: { arrows: [{ from: 'a4', to: 'a5', color: 'green' }], squares: [{ square: 'c8', color: 'red' }], note: 'Red is Black’s king, already on the queenside.' },
      5: { arrows: [{ from: 'a5', to: 'a6', color: 'green' }], squares: [{ square: 'b7', color: 'red' }], note: 'Red is Black’s king, guarding a6.' },
    },
    completionText: paragraphs('Black took the pawn, and it is a draw.', 'Grabbing d6 moved your king away from c7, and Black’s king walked straight through.'),
  },
  {
    id: 'shoulder-check-2',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: just running with the a-pawn lets Black’s king reach the corner in front of it, and the position is a draw.',
    startFen: ANCHOR,
    moves: ['a4a5', 'd8c8', 'a5a6', 'c8b8'],
    coachText: {
      1: paragraphs('Same position.', 'Another idea: forget the d-pawn and just run with the a-pawn.', 'Test it.', 'Play a5.'),
      3: paragraphs('Black’s king stepped to c8, heading for the corner.', 'Keep running.', 'Play a6.'),
    },
    visuals: {
      1: { arrows: [{ from: 'a4', to: 'a5', color: 'green' }, { from: 'd8', to: 'b8', color: 'red' }], note: 'Red is the route Black’s king wants.' },
      3: { arrows: [{ from: 'a5', to: 'a6', color: 'green' }], squares: [{ square: 'b8', color: 'red' }], note: 'Red is b8, where Black’s king is heading.' },
    },
    completionText: paragraphs('A draw.', 'Black’s king reached b8, in front of your pawn.', 'Your king did nothing to stop it getting there.'),
  },
  {
    id: 'shoulder-check-3',
    keyMoves: [1],
    distinctnessNote: 'The fix: Kb7, sideways and away from the d-pawn, shuts Black’s king out of c7 and c8, and the a-pawn runs home.',
    startFen: ANCHOR,
    moves: ['c6b7', 'd6d5', 'a4a5', 'd5d4', 'a5a6', 'd4d3', 'a6a7', 'd3d2', 'a7a8q'],
    coachText: {
      1: paragraphs('Same position.', 'Black’s king needs c7 or c8 to reach your pawn.', 'Step into its path. On b7 your king takes both squares away.', 'This is the only winning move.', 'Play Kb7.'),
      3: paragraphs('Black’s king is shut out, so Black runs with the d-pawn.', 'Your pawn is faster.', 'Play a5.'),
      5: paragraphs('Keep running. Your king still blocks Black’s king.', 'Play a6.'),
      7: paragraphs('Push again.', 'Play a7.'),
      9: paragraphs('Promote, with check.', 'Play a8=Q+.'),
    },
    visuals: {
      1: { arrows: [{ from: 'c6', to: 'b7', color: 'green' }], squares: [{ square: 'c7', color: 'blue' }, { square: 'c8', color: 'blue' }], note: 'Blue shows the squares your king takes away from Black’s king.' },
      3: { arrows: [{ from: 'a4', to: 'a5', color: 'green' }], squares: [{ square: 'd5', color: 'red' }], note: 'Red is Black’s pawn, two moves behind yours.' },
      5: { arrows: [{ from: 'a5', to: 'a6', color: 'green' }], squares: [{ square: 'c7', color: 'blue' }, { square: 'c8', color: 'blue' }], note: 'Blue shows the squares your king still covers.' },
      7: { arrows: [{ from: 'a6', to: 'a7', color: 'green' }], note: 'Green advances the pawn.' },
      9: { arrows: [{ from: 'a7', to: 'a8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        c6d6: { text: paragraphs('You tested this already.', 'Grabbing d6 lets Black’s king through to c8.'), reply: 'd8c8' },
        a4a5: { text: paragraphs('You tested this too.', 'Black’s king walks to c8 and reaches the corner.'), reply: 'd8c8' },
      },
    },
    completionText: paragraphs('You win.', 'Your king stepped sideways, away from the free pawn, and stood in Black’s king’s path.', 'That is shouldering: use your king as a wall, so the other king has to take the long way round.'),
  },
  {
    id: 'shoulder-check-4',
    practiceEligible: true,
    distinctnessNote: 'One variable changed: Black’s king starts on e8, one square further away, so running with the pawn also wins; grabbing d6 still draws.',
    startFen: '4k3/8/2Kp4/8/P7/8/8/8 w - - 0 1',
    moves: ['a4a5', 'e8d8', 'a5a6', 'd8c8', 'a6a7', 'c8d8', 'a7a8q'],
    coachText: {
      1: paragraphs('One thing changed: Black’s king starts on e8, one square further away.', 'Count its route to b8: it is now a move too slow, so you can just run.', 'Grabbing d6 would still let it through.', 'Play a5.'),
      3: paragraphs('Black’s king is one step behind.', 'Play a6.'),
      5: paragraphs('Black’s king reached c8.', 'Your king covers b7, and after a7 your pawn covers b8.', 'Play a7.'),
      7: paragraphs('Promote, with check.', 'Play a8=Q+.'),
    },
    visuals: {
      1: { arrows: [{ from: 'a4', to: 'a5', color: 'green' }, { from: 'e8', to: 'b8', color: 'red' }], squares: [{ square: 'e8', color: 'yellow' }], note: 'Yellow is Black’s king, one square further back. Red is its route.' },
      3: { arrows: [{ from: 'a5', to: 'a6', color: 'green' }], note: 'Green advances the pawn.' },
      5: { arrows: [{ from: 'a6', to: 'a7', color: 'green' }], squares: [{ square: 'b7', color: 'blue' }, { square: 'b8', color: 'blue' }], note: 'Blue shows squares Black’s king will not be able to use.' },
      7: { arrows: [{ from: 'a7', to: 'a8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        c6d6: { text: paragraphs('Grabbing d6 still lets Black’s king through to c8.', 'It draws. You have a move to spare, so just run.'), reply: 'e8d8' },
      },
    },
    completionText: paragraphs('You win.', 'With Black’s king one square further away, you did not need to block it.', 'Shoulder when the race is close. Count the other king’s route first.'),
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
  sequenceId: 'shoulder-check-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
