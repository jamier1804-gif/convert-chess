// Shouldering: use your king to block the enemy king's path and force it
// the long way round, gaining a tempo while you go for a pawn or escort one.
//
// Follows a video lesson, line for line, as supplied by the course author.
// Scene 1: Kc6 and Kc7 keep Black's king from the a-pawn's corner. Example 2
// (White Ke6, a6; Black Kc3, a7): Kd7? and Kd6? let Black reach c7 and draw;
// Kd5! blocks the d4-e5 shortcut and wins. Example 3 (White Kc2, b2; Black
// Kf3, b7): the direct Kc3? lets Black race to b2; Kd3! takes e4 and then e6
// away and wins the race. Last: the real games Westerinen–Smyslov 1975 and
// Smirin–Anand 1994. Every claim is checked by
// scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Do not just take the shortest route: put your king in the enemy king’s path, so it has to go the long way round.';
const A_PAWNS = '8/p7/P3K3/8/8/2k5/8/8 w - - 0 1';
const B_PAWNS = '8/1p6/8/8/8/5k2/1PK5/8 w - - 0 1';

export const shoulderingScenes = [
  {
    id: 'shoulder-check-1',
    distinctnessNote: 'Scene 1: instead of pushing the a-pawn, Kc6 and Kc7 block Black’s king from the promotion corner, and the pawn walks home.',
    startFen: '8/8/4k3/1K6/P7/8/8/8 w - - 0 1',
    moves: ['b5c6', 'e6f5', 'c6c7', 'f5e6', 'a4a5', 'e6d5', 'a5a6', 'd5c5', 'a6a7', 'c5b5', 'a7a8q'],
    coachText: {
      1: paragraphs('Welcome to Shouldering the Enemy King.', 'Body-checking, often called shouldering, means using your king to block the enemy king’s path, forcing it to take a longer route.', 'The benefit is time: while the enemy king walks round, you gain a tempo.', 'You are White. Do not push the pawn yet, or Black’s king walks over to the corner in front of it.', 'Put your king in the way first, to stop Black’s king crossing toward c8.', 'Play Kc6.'),
      3: paragraphs('Reinforce the barrier, so Black’s king cannot get near b8 or c8.', 'Play Kc7.'),
      5: paragraphs('Black’s king is shut out of the corner. Now push.', 'Play a5.'),
      7: paragraphs('Keep pushing: your king guards the pawn’s path.', 'Play a6.'),
      9: paragraphs(
        'Your king on c7 keeps Black’s king off b6, b7 and b8.',
        'Push.',
        'Play a7.',
      ),
      11: paragraphs(
        'Nothing can stop it now.',
        'Promote.',
        'Play a8=Q.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'b5', to: 'c6', color: 'green' }], squares: [{ square: 'c7', color: 'yellow' }, { square: 'd7', color: 'blue' }], note: 'Yellow is the route to the corner. Blue is a square your king takes from Black’s king.' },
      3: { arrows: [{ from: 'c6', to: 'c7', color: 'green' }], squares: [{ square: 'b8', color: 'blue' }, { square: 'd8', color: 'blue' }], note: 'Blue shows squares your king will take from Black’s king.' },
      5: { arrows: [{ from: 'a4', to: 'a5', color: 'green' }], squares: [{ square: 'a8', color: 'yellow' }], note: 'Yellow is the promotion square.' },
      7: { arrows: [{ from: 'a5', to: 'a6', color: 'green' }] },
      9: { arrows: [{ from: 'a6', to: 'a7', color: 'green' }] },
      11: { arrows: [{ from: 'a7', to: 'a8', color: 'green' }] },
    },
    completionText: paragraphs('You win.', 'Your king stood in the way, so Black’s king never reached the corner in front of your pawn.'),
  },
  {
    id: 'shoulder-check-2',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: Kd7 reaches a7 in four moves, but Black’s king gets to c7 and it ends in stalemate.',
    startFen: A_PAWNS,
    moves: ['e6d7', 'c3d4', 'd7c7', 'd4d5', 'c7b7', 'd5d6', 'b7a7', 'd6c7', 'a7a8', 'c7c8', 'a6a7', 'c8c7'],
    betterMoves: {
      1: {
        e6d5: paragraphs('Kd5 is the only move that keeps the win.', 'We will play it in example 4.', 'Test d7 first. Play Kd7.'),
      },
    },
    coachText: {
      1: paragraphs('A new position. Your target is the a7 pawn.', 'Three king routes reach it in four moves: via d7, d6 or d5.', 'They look equally fast, but they are not equally good: what matters is what Black’s king does in the meantime.', 'Test d7 first.', 'Play Kd7.'),
      3: paragraphs('Black’s king is taking the shortcut, through d4 and toward c7.', 'Play Kc7.'),
      5: paragraphs(
        'Black’s king is still coming, through d5.',
        'Play Kb7.',
      ),
      7: paragraphs('Take the pawn.', 'Play Kxa7.'),
      9: paragraphs('Black’s king reached c7, and your king is trapped against the a-file.', 'Play Ka8.'),
      11: paragraphs(
        'Black’s king is on c8, right beside your pawn’s path.',
        'Push.',
        'Play a7.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'e6', to: 'd7', color: 'green' }, { from: 'c3', to: 'd4', color: 'red' }], squares: [{ square: 'c7', color: 'yellow' }], note: 'Red is Black’s route. Yellow is c7, the drawing square.' },
      3: { arrows: [{ from: 'd7', to: 'c7', color: 'green' }] },
      5: { arrows: [{ from: 'c7', to: 'b7', color: 'green' }] },
      7: { arrows: [{ from: 'b7', to: 'a7', color: 'green' }] },
      9: { arrows: [{ from: 'a7', to: 'a8', color: 'green' }] },
      11: { arrows: [{ from: 'a6', to: 'a7', color: 'green' }] },
    },
    completionText: paragraphs('Stalemate: a draw.', 'Your route reached a7 in time, but it did nothing to slow Black’s king, which took the shortcut through d4 to c7.'),
  },
  {
    id: 'shoulder-check-3',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: Kd6 is another four-move route, but Black goes round through e5 and again reaches c7.',
    startFen: A_PAWNS,
    moves: ['e6d6', 'c3d4', 'd6c6', 'd4e5', 'c6b7', 'e5d6', 'b7a7', 'd6c7'],
    betterMoves: {
      1: {
        e6d5: paragraphs('Kd5 is the only move that keeps the win.', 'We will play it in example 4.', 'Test the middle route. Play Kd6.'),
      },
    },
    coachText: {
      1: paragraphs('Same position.', 'Test the middle route.', 'Play Kd6.'),
      3: paragraphs(
        'Black’s king is coming, through d4, straight toward your pawn.',
        'Play Kc6.',
      ),
      5: paragraphs('Black went round through e5, another shortcut.', 'Play Kb7.'),
      7: paragraphs('Take the pawn.', 'Play Kxa7.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e6', to: 'd6', color: 'green' }, { from: 'c3', to: 'd4', color: 'red' }], squares: [{ square: 'c7', color: 'yellow' }], note: 'Red is Black’s route. Yellow is c7, the drawing square.' },
      3: { arrows: [{ from: 'd6', to: 'c6', color: 'green' }] },
      5: { arrows: [{ from: 'c6', to: 'b7', color: 'green' }] },
      7: { arrows: [{ from: 'b7', to: 'a7', color: 'green' }], squares: [{ square: 'c7', color: 'red' }], note: 'Red is c7: Black’s king steps there next.' },
    },
    completionText: paragraphs('A draw.', 'Black’s king reached c7 again, and it holds the same way as before.'),
  },
  {
    id: 'shoulder-check-4',
    keyMoves: [1],
    distinctnessNote: 'The fix: Kd5 is also four moves from a7, but it blocks Black’s shortcut through d4 and e5. White takes a7, guards it from b8 and queens.',
    startFen: A_PAWNS,
    moves: ['e6d5', 'c3d3', 'd5c6', 'd3d4', 'c6b7', 'd4d5', 'b7a7', 'd5c6', 'a7b8', 'c6b6', 'a6a7', 'b6c6', 'a7a8q'],
    coachText: {
      1: paragraphs('Same position.', 'Take the route that also gets in the way.', 'From d5 your king stands right on Black’s path and takes away the shortcut through d4 and e5.', 'It reaches a7 just as fast, but now Black has to go the long way round.', 'This is the only winning move.', 'Play Kd5.'),
      3: paragraphs('Black had to go the long way.', 'Play Kc6.'),
      5: paragraphs(
        'Black’s king is a step behind now.',
        'Play Kb7.',
      ),
      7: paragraphs('Take the pawn.', 'Play Kxa7.'),
      9: paragraphs('Guard your pawn’s path from b8.', 'Play Kb8.'),
      11: paragraphs(
        'Your king on b8 guards a7 and a8.',
        'Push.',
        'Play a7.',
      ),
      13: paragraphs(
        'Promote, with check.',
        'Play a8=Q+.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'e6', to: 'd5', color: 'green' }], squares: [{ square: 'd4', color: 'blue' }, { square: 'e5', color: 'blue' }], note: 'Blue shows the shortcut squares your king takes from Black.' },
      3: { arrows: [{ from: 'd5', to: 'c6', color: 'green' }] },
      5: { arrows: [{ from: 'c6', to: 'b7', color: 'green' }] },
      7: { arrows: [{ from: 'b7', to: 'a7', color: 'green' }] },
      9: { arrows: [{ from: 'a7', to: 'b8', color: 'green' }] },
      11: { arrows: [{ from: 'a6', to: 'a7', color: 'green' }], squares: [{ square: 'a8', color: 'blue' }], note: 'Blue is the queening square, covered by your king.' },
      13: { arrows: [{ from: 'a7', to: 'a8', color: 'green' }] },
    },
    refutations: {
      1: {
        e6d7: { text: paragraphs('You tested this already.', 'Black’s king takes the shortcut and reaches c7.'), reply: 'c3d4' },
        e6d6: { text: paragraphs('You tested this too.', 'Black’s king goes round and reaches c7.'), reply: 'c3d4' },
      },
    },
    completionText: paragraphs('You win.', 'Choosing the target square is not enough; your path there has to hold the other king up as well.'),
  },
  {
    id: 'shoulder-check-5',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: the direct Kc3 lets Black’s king come round through e4 and e5 and attack b2 while White attacks b7.',
    startFen: B_PAWNS,
    moves: ['c2c3', 'f3e4', 'c3c4', 'e4e5', 'c4c5', 'e5e6', 'c5b6', 'e6d5'],
    betterMoves: {
      1: {
        c2d3: paragraphs('Kd3 is the only move that keeps the win.', 'We will play it in example 6.', 'First, test Kc3 and see what goes wrong. Play Kc3.'),
      },
    },
    coachText: {
      1: paragraphs('A new race. You want to win b7 before Black’s king gets to your pawn.', 'The direct route along the c-file is the shortest. Test it.', 'Play Kc3.'),
      3: paragraphs('Black’s king came in through e4, heading for your pawn.', 'Play Kc4.'),
      5: paragraphs(
        'Black’s king keeps coming round.',
        'Play Kc5.',
      ),
      7: paragraphs('Attack the pawn.', 'Play Kb6.'),
    },
    visuals: {
      1: { arrows: [{ from: 'c2', to: 'c3', color: 'green' }, { from: 'f3', to: 'e4', color: 'red' }], note: 'Red is Black’s route back toward your pawn.' },
      3: { arrows: [{ from: 'c3', to: 'c4', color: 'green' }] },
      5: { arrows: [{ from: 'c4', to: 'c5', color: 'green' }] },
      7: { arrows: [{ from: 'c5', to: 'b6', color: 'green' }] },
    },
    completionText: paragraphs('A draw.', 'You attack b7, but Black’s king came round through e4, e5 and d5 and attacks your pawn too: each side takes the other’s pawn.'),
  },
  {
    id: 'shoulder-check-6',
    practiceEligible: true,
    keyMoves: [1],
    distinctnessNote: 'The fix: Kd3 takes e4 from Black’s king, and Kd5 later takes e6. White wins the race by a tempo and queens the b-pawn.',
    startFen: B_PAWNS,
    moves: ['c2d3', 'f3f4', 'd3d4', 'f4f5', 'd4d5', 'f5f6', 'd5d6', 'f6f5', 'b2b4', 'f5e4', 'b4b5', 'e4d4', 'b5b6', 'd4c4', 'd6c7', 'c4c5', 'c7b7', 'c5b5', 'b7c7', 'b5a6', 'b6b7', 'a6a7', 'b7b8q'],
    coachText: {
      1: paragraphs('Same position.', 'Do not choose a route only because it is the shortest.', 'From d3 your king still heads for b7, and it also takes e4 away from Black’s king.', 'This is the only winning move.', 'Play Kd3.'),
      3: paragraphs('Black’s king had to go round. Keep shouldering.', 'Play Kd4.'),
      5: paragraphs('Now take e6 away as well.', 'Play Kd5.'),
      7: paragraphs('Black’s king has been pushed further and further out.', 'Play Kd6.'),
      9: paragraphs('Now run with your pawn: Black’s king is a tempo short.', 'Play b4.'),
      11: paragraphs('Keep pushing.', 'Play b5.'),
      13: paragraphs(
        'Black’s king is chasing your pawn, one step behind.',
        'Push.',
        'Play b6.',
      ),
      15: paragraphs('Go for b7.', 'Play Kc7.'),
      17: paragraphs('Take it. You got there one tempo earlier.', 'Play Kxb7.'),
      19: paragraphs(
        'Black’s king attacks your pawn, but your king protects it.',
        'From c7 your king still protects it and guards b8.',
        'Play Kc7.',
      ),
      21: paragraphs('Black’s king never reached a6 in time.', 'Play b7.'),
      23: paragraphs(
        'Promote, with check.',
        'Play b8=Q+.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'c2', to: 'd3', color: 'green' }], squares: [{ square: 'e4', color: 'blue' }], note: 'Blue is e4, the square your king takes from Black.' },
      3: { arrows: [{ from: 'd3', to: 'd4', color: 'green' }], squares: [{ square: 'e5', color: 'blue' }], note: 'Blue is e5, taken from Black’s king.' },
      5: { arrows: [{ from: 'd4', to: 'd5', color: 'green' }], squares: [{ square: 'e6', color: 'blue' }], note: 'Blue is e6, the next shortcut you take away.' },
      7: { arrows: [{ from: 'd5', to: 'd6', color: 'green' }] },
      9: { arrows: [{ from: 'b2', to: 'b4', color: 'green' }] },
      11: { arrows: [{ from: 'b4', to: 'b5', color: 'green' }] },
      13: { arrows: [{ from: 'b5', to: 'b6', color: 'green' }] },
      15: { arrows: [{ from: 'd6', to: 'c7', color: 'green' }] },
      17: { arrows: [{ from: 'c7', to: 'b7', color: 'green' }] },
      19: { arrows: [{ from: 'b7', to: 'c7', color: 'green' }], squares: [{ square: 'b8', color: 'blue' }], note: 'Blue is the queening square your king covers.' },
      21: { arrows: [{ from: 'b6', to: 'b7', color: 'green' }] },
      23: { arrows: [{ from: 'b7', to: 'b8', color: 'green' }] },
    },
    refutations: {
      1: {
        c2c3: { text: paragraphs('You tested this already.', 'Black’s king comes in through e4 and the race is a draw.'), reply: 'f3e4' },
      },
    },
    completionText: paragraphs('You win.', 'Standing in the enemy king’s path gains you a tempo and keeps it away.'),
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
      1: { arrows: [{ from: 'e2', to: 'e3', color: 'green' }, { from: 'c3', to: 'd3', color: 'red' }], note: 'Red is the route Black’s king wants.' },
      3: { arrows: [{ from: 'e3', to: 'e2', color: 'green' }], squares: [{ square: 'd2', color: 'blue' }, { square: 'd1', color: 'blue' }], note: 'Blue shows squares your king keeps from Black’s king.' },
      5: { arrows: [{ from: 'e2', to: 'e1', color: 'green' }] },
      7: { arrows: [{ from: 'e1', to: 'd1', color: 'green' }], note: '' },
      9: { arrows: [{ from: 'd1', to: 'e1', color: 'green' }] },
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
      1: paragraphs('You are Black. White’s f-pawn will queen, so your h-pawn has to queen too.', 'White’s king wants to reach f1 or f2 to stop your pawn.', 'Kg2 covers both squares and clears the way for your pawn. This is the only drawing move.', 'Play Kg2.'),
      3: paragraphs('White’s king cannot get near your pawn.', 'Play h3.'),
      5: paragraphs(
        'White’s pawn is about to queen, and yours is one step behind.',
        'Keep pushing.',
        'Play h2.',
      ),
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
  name: 'Shouldering the Enemy King',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'shoulder-check-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
