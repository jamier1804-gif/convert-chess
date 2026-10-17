// Draws Against Rook Pawns: the edge of the board helps the defender. Reach
// the corner in front of the rook pawn, or keep the attacking king boxed in
// there, and stalemate saves you.
//
// Follows a video lesson, line for line, as supplied by the course author.
// Example 1: the king is already in front, Kh1 and Kg1 draw. Example 2:
// Black's king is in front, but Kf2 and Kf1 box it in. Example 3: after
// ...h3, Kf3? lets the king reach g1 and loses, Kf1! draws. Example 4: from
// far away, race to g1/h1, not to the pawn. Last: the real games
// Svidler–Carlsen 2018 and Polgar–Anand 2005. Every claim is checked by
// scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Against a rook pawn, get to the corner in front of it, or keep the attacking king boxed in there: stalemate saves you.';
const ANCHOR = '8/8/8/p3k2K/P6P/8/8/8 b - - 0 50';
const ACCURACY = '8/8/8/8/5K1p/7k/8/8 w - - 0 1';
const go = (from, to, extra = {}) => ({ arrows: [{ from, to, color: 'green' }], ...extra });

export const rookPawnDrawScenes = [
  {
    id: 'rook-pawn-draws-1',
    distinctnessNote: 'Example 1: White’s king is already in front of the h-pawn. It shuffles between h1 and g1, and the game ends in stalemate.',
    startFen: '8/8/8/8/7k/7p/7K/8 w - - 0 1',
    moves: ['h2h1', 'h4g3', 'h1g1', 'h3h2', 'g1h1', 'g3h3'],
    coachText: {
      1: paragraphs('Welcome to the Rook-Pawn Corner: draws against a- and h-pawns.', 'They are good news for the defender: the edge removes one side the attacking king could go round.', 'Against a rook pawn, reaching the corner square in front of it makes the draw easy.', 'You are White, and your king already blocks the pawn. Step into the corner.', 'Play Kh1.'),
      3: paragraphs('Black’s king came closer.', 'You just move between g1 and h1.', 'Play Kg1.'),
      5: paragraphs(
        'Black pushed with check.',
        'Back into the corner: Black’s king can never push yours out of it.',
        'Play Kh1.',
      ),
    },
    visuals: {
      1: go('h2', 'h1', { squares: [{ square: 'g1', color: 'yellow' }], note: 'Yellow is g1, the other drawing square.' }),
      3: go('h1', 'g1'),
      5: go('g1', 'h1'),
    },
    completionText: paragraphs('Stalemate: a draw.', 'Black could only push your king aside from a file beyond the h-file, which does not exist.'),
  },
  {
    id: 'rook-pawn-draws-2',
    keyMoves: [1],
    distinctnessNote: 'Example 2: Black’s king is in front of its pawn, but White follows it with Kf2 and Kf1 and keeps it boxed in; ...h2 ends in stalemate.',
    startFen: '8/8/8/8/8/4K2p/7k/8 w - - 0 1',
    moves: ['e3f2', 'h2h1', 'f2f1', 'h1h2', 'f1f2', 'h2h1', 'f2f1', 'h3h2', 'f1f2'],
    coachText: {
      1: paragraphs('A new position. This time Black’s king is in front of its pawn, which is normally what the attacker wants.', 'But the edge of the board can work for you too: shut the king in so it never escapes the corner.', 'This is the only drawing move.', 'Play Kf2.'),
      3: paragraphs('Follow the king, keeping it trapped against the edge.', 'Play Kf1.'),
      5: paragraphs(
        'Black’s king stepped out to h2.',
        'Follow it again: from f2 your king covers g1, g2 and g3.',
        'Play Kf2.',
      ),
      7: paragraphs(
        'Black’s king went back into the corner.',
        'Keep boxing it in: from f1 your king covers g1 and g2.',
        'Play Kf1.',
      ),
      9: paragraphs('Black finally pushed the pawn.', 'Close the box.', 'Play Kf2.'),
    },
    visuals: {
      1: go('e3', 'f2', { squares: [{ square: 'g1', color: 'blue' }, { square: 'g2', color: 'blue' }, { square: 'g3', color: 'blue' }], note: 'Blue shows the squares your king keeps Black’s king off.' }),
      3: go('f2', 'f1'),
      5: go('f1', 'f2'),
      7: go('f2', 'f1'),
      9: go('f1', 'f2'),
    },
    completionText: paragraphs('Stalemate: a draw.', 'Black’s king never got out of the box, and when the pawn moved, Black had no legal moves left.'),
  },
  {
    id: 'rook-pawn-draws-3',
    sceneRole: 'experiment',
    distinctnessNote: 'Example 3, experiment: after ...h3, Kf3 steps the wrong way. Black’s king reaches g1, beside the promotion square, and the pawn queens.',
    startFen: ACCURACY,
    moves: ['f4f3', 'h3h2', 'f3f2', 'h4h3', 'f2f3', 'h2g1', 'f3g3', 'h3h2', 'g3f4', 'h2h1q'],
    betterMoves: {
      5: {
        f2f1: paragraphs('Kf1 is the only move that keeps the draw.', 'We will play it in example 4.', 'Test the natural move, stepping up beside the pawn, first. Play Kf3.'),
      },
    },
    coachText: {
      1: paragraphs('A new position. Here you have two jobs.', 'Stop Black’s king reaching g1, beside the promotion square, and keep your own road to the corner.', 'Play Kf3.'),
      3: paragraphs(
        'Black’s king went to h2.',
        'Box it in: from f2 your king covers g1, g2 and g3.',
        'Play Kf2.',
      ),
      5: paragraphs('Black pushed to h3, and now every move matters.', 'Test the natural move, stepping up beside the pawn.', 'Play Kf3.'),
      7: paragraphs('Black’s king reached g1, beside the promotion square, where it supports the pawn.', 'Play Kg3.'),
      9: paragraphs(
        'Too late: the pawn queens next move, and Black’s king already owns g1.',
        'Play Kf4.',
      ),
    },
    visuals: {
      1: go('f4', 'f3'),
      3: go('f3', 'f2'),
      5: go('f2', 'f3', { squares: [{ square: 'g1', color: 'red' }], note: 'Red is g1: Black’s king gets there now.' }),
      7: go('f3', 'g3'),
      9: go('g3', 'f4', { squares: [{ square: 'h1', color: 'red' }], note: 'Red is the promotion square.' }),
    },
    completionText: paragraphs('Black queens and wins.', 'You stepped the wrong way and let Black’s king reach g1.', 'Never let the attacking king onto the square beside the promotion square.'),
  },
  {
    id: 'rook-pawn-draws-4',
    keyMoves: [5],
    distinctnessNote: 'Example 3, the fix: Kf1 keeps g1 and the road to the corner. After ...Kg3, Kg1 and Kh1 reach the corner and the game ends in stalemate.',
    startFen: ACCURACY,
    moves: ['f4f3', 'h3h2', 'f3f2', 'h4h3', 'f2f1', 'h2g3', 'f1g1', 'h3h2', 'g1h1', 'g3h3'],
    coachText: {
      1: paragraphs(
        'Same position.',
        'Again, start by heading toward the corner.',
        'Play Kf3.',
      ),
      3: paragraphs(
        'Black’s king went to h2.',
        'Box it in: from f2 your king covers g1, g2 and g3.',
        'Play Kf2.',
      ),
      5: paragraphs('Black pushed to h3.', 'Keep g1 for yourself and stay ready to run into the corner: f1 does both jobs.', 'This is the only drawing move.', 'Play Kf1.'),
      7: paragraphs('Black’s king stepped out of the corner.', 'Take the corner yourself.', 'Play Kg1.'),
      9: paragraphs(
        'Black pushed with check.',
        'Step into the corner: Black has no way to push you out.',
        'Play Kh1.',
      ),
    },
    visuals: {
      1: go('f4', 'f3'),
      3: go('f3', 'f2'),
      5: go('f2', 'f1', { squares: [{ square: 'g1', color: 'blue' }], note: 'Blue is g1, which your king keeps from Black’s king.' }),
      7: go('f1', 'g1'),
      9: go('g1', 'h1'),
    },
    refutations: {
      5: {
        f2f3: { text: paragraphs('You tested this already.', 'Black’s king reaches g1 and the pawn queens.'), reply: 'h2g1' },
      },
    },
    completionText: paragraphs('Stalemate: a draw.', 'After h3 you had two jobs: keep Black’s king boxed in, and keep your road to the corner.', 'Going to f1 did both; stepping up beside the pawn did neither.'),
  },
  {
    id: 'rook-pawn-draws-5',
    practiceEligible: true,
    distinctnessNote: 'Example 4: White’s king starts far away. It races for g1 and h1, not for the pawn, and gets to g1 just in time.',
    startFen: '8/7p/4k3/2K5/8/8/8/8 w - - 0 1',
    moves: ['c5d4', 'e6f5', 'd4e3', 'f5g4', 'e3f2', 'g4h3', 'f2g1'],
    coachText: {
      1: paragraphs('A new position. Your king looks far from the h-pawn.', 'But your target is not the pawn: it is the drawing zone at g1 and h1.', 'Take the diagonal, the shortest road there.', 'If Black just pushes the pawn, your king keeps running toward the h-file and gets in front of it.', 'Play Kd4.'),
      3: paragraphs('Black is using its king to try to cut you off.', 'Keep going.', 'Play Ke3.'),
      5: paragraphs('Keep heading for the corner.', 'Play Kf2.'),
      7: paragraphs('Black’s king reached h3.', 'Get to g1 just in time.', 'Play Kg1.'),
    },
    visuals: {
      1: go('c5', 'd4', { squares: [{ square: 'g1', color: 'yellow' }, { square: 'h1', color: 'yellow' }], note: 'Yellow is the drawing zone.' }),
      3: go('d4', 'e3'),
      5: go('e3', 'f2'),
      7: go('f2', 'g1', { squares: [{ square: 'h1', color: 'yellow' }], note: 'Yellow is the corner.' }),
    },
    completionText: paragraphs('A draw.', 'From g1 you move between g1 and h1, and Black can never force your king out.', 'When you are far away, race to the drawing zone, not to the pawn.'),
  },
  {
    id: 'rook-pawn-draws-6',
    keyMoves: [3, 5, 7],
    learnerSide: 'black',
    distinctnessNote: 'Real game, Svidler–Carlsen 2018: Carlsen’s Kf5, Kf6, Kf7, Kg7 reaches the h8 corner; White cannot drive the king out and the game ends in stalemate.',
    startFen: ANCHOR,
    moves: ['e5f5', 'h5h6', 'f5f6', 'h4h5', 'f6f7', 'h6g5', 'f7g7', 'h5h6', 'g7h7', 'g5h5', 'h7h8', 'h5g6', 'h8g8', 'h6h7', 'g8h8', 'g6h6'],
    coachText: {
      1: paragraphs('A real game: Svidler against Carlsen, European Club Cup 2018. You are Black, a pawn down.', 'Going after the a4 pawn wins it, but White’s h-pawn queens.', 'Forget it. Race your king toward the h8 corner.', 'Play Kf5.'),
      3: paragraphs('White’s king went to h6, in front of its own pawn.', 'Keep it boxed in on the h-file. This is the only drawing move.', 'Play Kf6.'),
      5: paragraphs('White pushed the pawn.', 'Head for g7. This is the only drawing move.', 'Play Kf7.'),
      7: paragraphs('White’s king stepped out to g5.', 'Get in front of the pawn. This is the only drawing move.', 'Play Kg7.'),
      9: paragraphs('White pushed with check.', 'Stay in the corner.', 'Play Kh7.'),
      11: paragraphs('Step into the corner itself.', 'Play Kh8.'),
      13: paragraphs('Keep moving between g8 and h8.', 'Play Kg8.'),
      15: paragraphs('Back into the corner.', 'Play Kh8.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e5', to: 'f5', color: 'green' }, { from: 'f5', to: 'g7', color: 'blue' }], squares: [{ square: 'h8', color: 'yellow' }], note: 'Yellow is the corner. Blue is your road to it.' },
      3: { arrows: [{ from: 'f5', to: 'f6', color: 'green' }], squares: [{ square: 'g7', color: 'blue' }], note: 'Blue is g7, which your king will take.' },
      5: { arrows: [{ from: 'f6', to: 'f7', color: 'green' }], squares: [{ square: 'g7', color: 'blue' }, { square: 'h8', color: 'yellow' }], note: 'Blue is g7. Yellow is the corner.' },
      7: { arrows: [{ from: 'f7', to: 'g7', color: 'green' }], squares: [{ square: 'h8', color: 'yellow' }], note: 'Yellow is the corner, next to your king.' },
      9: { arrows: [{ from: 'g7', to: 'h7', color: 'green' }], note: 'Green keeps your king in front of the pawn.' },
      11: { arrows: [{ from: 'h7', to: 'h8', color: 'green' }], note: 'Green steps into the corner.' },
      13: { arrows: [{ from: 'h8', to: 'g8', color: 'green' }], note: 'Green shuffles between g8 and h8.' },
      15: { arrows: [{ from: 'g8', to: 'h8', color: 'green' }], note: 'Green steps back into the corner.' },
    },
    refutations: {
      1: {
        e5d4: { text: paragraphs('Winning a4 lets the h-pawn queen.', 'Race for the corner instead.'), reply: 'h5g6' },
      },
    },
    completionText: paragraphs('Stalemate: a draw. This is how Carlsen held the game.', 'Your king reached the corner in front of the h-pawn, and White had no way to push it out.'),
  },
  {
    id: 'rook-pawn-draws-7',
    practiceEligible: true,
    keyMoves: [7],
    distinctnessNote: 'Real game: Polgar–Anand, M-Tel Masters 2005. White’s king races to the a-pawn’s corner and then trades the b-pawn for it.',
    startFen: '5K2/8/8/p7/5k2/1P6/8/8 w - - 1 65',
    moves: ['f8e7', 'f4e5', 'e7d7', 'e5d5', 'd7c7', 'd5c5', 'c7b7', 'c5b4', 'b7a6', 'a5a4', 'b3a4', 'b4a4'],
    coachText: {
      1: paragraphs('You are White, defending against a passed a-pawn.', 'Your king must get to its corner, in front of it.', 'Play Ke7.'),
      3: paragraphs(
        'Black’s king is shadowing yours.',
        'Keep walking toward the queenside.',
        'Play Kd7.',
      ),
      5: paragraphs('Black’s king is walking alongside you.', 'Play Kc7.'),
      7: paragraphs('Reach the a-pawn’s path first. This is the only drawing move.', 'Play Kb7.'),
      9: paragraphs('Your king is in front of the a-pawn now.', 'Play Ka6.'),
      11: paragraphs('Trade off the last Black pawn.', 'Play bxa4.'),
    },
    visuals: {
      1: { arrows: [{ from: 'f8', to: 'e7', color: 'green' }, { from: 'e7', to: 'b7', color: 'blue' }], note: 'Blue is your road to the a-pawn’s corner.' },
      3: { arrows: [{ from: 'e7', to: 'd7', color: 'green' }], note: 'Green heads for the queenside.' },
      5: { arrows: [{ from: 'd7', to: 'c7', color: 'green' }], note: '' },
      7: { arrows: [{ from: 'c7', to: 'b7', color: 'green' }], squares: [{ square: 'a6', color: 'blue' }], note: 'Blue is a6, in front of the a-pawn.' },
      9: { arrows: [{ from: 'b7', to: 'a6', color: 'green' }] },
      11: { arrows: [{ from: 'b3', to: 'a4', color: 'green' }], note: 'Green takes the last Black pawn.' },
    },
    completionText: paragraphs('Bare kings: a draw. Polgar played exactly this.', 'Her king reached the a-pawn’s corner in time, so the extra pawn was worth nothing.'),
  },
].map((scene, index, all) => ({
  name: 'Drawing with a Rook Pawn',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'rook-pawn-draws-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
