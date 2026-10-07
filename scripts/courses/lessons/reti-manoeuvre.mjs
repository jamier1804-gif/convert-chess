// The Réti Manoeuvre: a king on the diagonal is as fast as a king on the
// file, so choose the diagonal route that chases the enemy pawn and heads
// toward your own pawn at the same time.
//
// Anchor: Réti's study (1921). White: Kh8, c6; Black: Ka6, h5; White to move.
// Kh7 (chasing down the file) loses; only Kg7 draws, with Kf6 and Ke7 or Ke5
// keeping both threats. Changed variable: the c-pawn on c5, where the same
// walk fails. Real games: Lasker–Tarrasch, St Petersburg 1914 (42.Kf5 the
// only draw) and Yates–Marshall, 1929 (Kb2 the only draw). Every claim is
// checked by scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'A diagonal king walk is as fast as a straight one: choose the route that chases the enemy pawn and supports your own at the same time.';
const ANCHOR = '7K/8/k1P5/7p/8/8/8/8 w - - 0 1';

export const retiScenes = [
  {
    id: 'reti-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: chasing the h-pawn straight down the file is too slow, and the pawn queens.',
    startFen: ANCHOR,
    moves: ['h8h7', 'h5h4', 'h7g6', 'h4h3', 'g6f6', 'h3h2', 'f6e7', 'h2h1q'],
    coachText: {
      1: paragraphs('Welcome to the Réti Manoeuvre.', 'A king moving diagonally reaches a square as fast as one moving straight, and the diagonal can do two jobs at once.', 'This is Réti’s famous study from 1921. You are White.', 'Black’s h-pawn looks unstoppable. The natural try is to chase it down the h-file. Test it.', 'Play Kh7.'),
      3: paragraphs('The pawn is still ahead of your king.', 'Play Kg6.'),
      5: paragraphs('You cannot catch it. Head for your own pawn instead.', 'Play Kf6.'),
      7: paragraphs('Too late on both sides.', 'Play Ke7.'),
    },
    visuals: {
      1: { arrows: [{ from: 'h8', to: 'h7', color: 'green' }, { from: 'h5', to: 'h1', color: 'red' }], squares: [{ square: 'c6', color: 'yellow' }], note: 'Red is the h-pawn’s road. Yellow is your own pawn.' },
      3: { arrows: [{ from: 'h7', to: 'g6', color: 'green' }], squares: [{ square: 'h4', color: 'red' }], note: 'Red is the h-pawn, still ahead of you.' },
      5: { arrows: [{ from: 'g6', to: 'f6', color: 'green' }], squares: [{ square: 'h3', color: 'red' }], note: 'Red is the h-pawn, two steps from queening.' },
      7: { arrows: [{ from: 'f6', to: 'e7', color: 'green' }], squares: [{ square: 'h1', color: 'red' }], note: 'Red is the promotion square.' },
    },
    completionText: paragraphs('Black queens and wins.', 'Chasing down the file did only one job, and it was not fast enough.'),
  },
  {
    id: 'reti-2',
    keyMoves: [1, 3, 7, 11],
    distinctnessNote: 'The fix: Kg7, Kf6, Ke7. Each diagonal step chases the h-pawn and heads for the c-pawn; both sides queen and it is a draw.',
    startFen: ANCHOR,
    moves: ['h8g7', 'h5h4', 'g7f6', 'h4h3', 'f6e7', 'h3h2', 'c6c7', 'a6b7', 'e7d7', 'h2h1q', 'c7c8q'],
    coachText: {
      1: paragraphs('Same position.', 'Go diagonally instead. Kg7 is just as close to the h-pawn, and it is one step closer to your c-pawn. This is the only drawing move.', 'Play Kg7.'),
      3: paragraphs('Black pushed the h-pawn.', 'Keep both threats alive: closer to the h-pawn, and closer to your c-pawn. This is the only drawing move.', 'Play Kf6.'),
      5: paragraphs('The h-pawn is out of reach now, but your king is near your c-pawn.', 'Play Ke7.'),
      7: paragraphs('Push. Your king will support the pawn. This is the only drawing move.', 'Play c7.'),
      9: paragraphs('Cover c8 for your pawn.', 'Play Kd7.'),
      11: paragraphs('Promote, with check. This is the only drawing move.', 'Play c8=Q+.'),
    },
    visuals: {
      1: { arrows: [{ from: 'h8', to: 'g7', color: 'green' }, { from: 'g7', to: 'f6', color: 'blue' }], squares: [{ square: 'h5', color: 'red' }, { square: 'c6', color: 'yellow' }], note: 'Blue is your diagonal route. It heads toward both pawns.' },
      3: { arrows: [{ from: 'g7', to: 'f6', color: 'green' }], squares: [{ square: 'h4', color: 'red' }, { square: 'c6', color: 'yellow' }], note: 'Red is the enemy pawn. Yellow is yours.' },
      5: { arrows: [{ from: 'f6', to: 'e7', color: 'green' }], squares: [{ square: 'c7', color: 'blue' }], note: 'Blue is c7, which your king is heading to support.' },
      7: { arrows: [{ from: 'c6', to: 'c7', color: 'green' }], squares: [{ square: 'e7', color: 'blue' }], note: 'Blue is your king, supporting the pawn.' },
      9: { arrows: [{ from: 'e7', to: 'd7', color: 'green' }], squares: [{ square: 'c8', color: 'blue' }], note: 'Blue is the promotion square your king covers.' },
      11: { arrows: [{ from: 'c7', to: 'c8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        h8h7: { text: paragraphs('You tested this already.', 'Chasing down the file is too slow.'), reply: 'h5h4' },
        c6c7: { text: paragraphs('Black’s king takes the pawn after Kb7, and the h-pawn runs.', 'Use your king first.'), reply: 'a6b7' },
      },
    },
    completionText: paragraphs('Both sides queen: a draw.', 'Your king chased the h-pawn and headed for your c-pawn with the same moves.', 'Black could not stop both threats.'),
  },
  {
    id: 'reti-3',
    keyMoves: [1, 3, 5],
    distinctnessNote: 'Same start, the other branch: Black stops the c-pawn with Kb6, and the diagonal king now catches the h-pawn.',
    startFen: ANCHOR,
    moves: ['h8g7', 'h5h4', 'g7f6', 'a6b6', 'f6e5', 'b6c6', 'e5f4', 'h4h3', 'f4g3', 'h3h2', 'g3h2'],
    coachText: {
      1: paragraphs('Same position, and Black will try something different this time.', 'Play Kg7.'),
      3: paragraphs('Keep both threats alive.', 'Play Kf6.'),
      5: paragraphs('Black went after your c-pawn instead of pushing.', 'Ke5 threatens to protect c6 from d6, and keeps heading for the h-pawn. This is the only drawing move.', 'Play Ke5.'),
      7: paragraphs('Black took your pawn, but Kf4 steps into the h-pawn’s square.', 'Play Kf4.'),
      9: paragraphs('Catch it.', 'Play Kg3.'),
      11: paragraphs('Take the last pawn.', 'Play Kxh2.'),
    },
    visuals: {
      1: { arrows: [{ from: 'h8', to: 'g7', color: 'green' }], note: 'Green starts the diagonal walk.' },
      3: { arrows: [{ from: 'g7', to: 'f6', color: 'green' }], note: 'Green keeps both threats alive.' },
      5: { arrows: [{ from: 'f6', to: 'e5', color: 'green' }], squares: [{ square: 'c6', color: 'yellow' }, { square: 'h4', color: 'red' }], note: 'Yellow is your pawn. Red is the h-pawn: Ke5 heads toward both.' },
      7: { arrows: [{ from: 'e5', to: 'f4', color: 'green' }], squares: [{ square: 'h4', color: 'red' }], note: 'Red is the h-pawn, now within reach.' },
      9: { arrows: [{ from: 'f4', to: 'g3', color: 'green' }], squares: [{ square: 'h2', color: 'red' }], note: 'Red is the pawn’s next square.' },
      11: { arrows: [{ from: 'g3', to: 'h2', color: 'green' }], note: 'Green takes the pawn.' },
    },
    completionText: paragraphs('Bare kings: a draw.', 'When Black stopped your pawn, your king was already close enough to catch the h-pawn.', 'One route, two threats: Black could stop only one of them.'),
  },
  {
    id: 'reti-4',
    distinctnessNote: 'One variable changed: the c-pawn starts on c5. The same diagonal walk now fails, because the second threat is one step too slow.',
    startFen: '7K/8/k7/2P4p/8/8/8/8 w - - 0 1',
    moves: ['h8g7', 'h5h4', 'g7f6', 'h4h3', 'f6e6', 'h3h2', 'c5c6', 'h2h1q'],
    coachText: {
      1: paragraphs('One thing changed: your pawn is on c5, one rank further back.', 'Try the same diagonal walk.', 'Play Kg7.'),
      3: paragraphs('Keep heading for both pawns.', 'Play Kf6.'),
      5: paragraphs('Get close to your own pawn.', 'Play Ke6.'),
      7: paragraphs('Push your pawn.', 'Play c6.'),
    },
    visuals: {
      1: { arrows: [{ from: 'h8', to: 'g7', color: 'green' }], squares: [{ square: 'c5', color: 'yellow' }], note: 'Yellow is your pawn, one rank further back.' },
      3: { arrows: [{ from: 'g7', to: 'f6', color: 'green' }], squares: [{ square: 'h4', color: 'red' }], note: 'Red is the h-pawn.' },
      5: { arrows: [{ from: 'f6', to: 'e6', color: 'green' }], squares: [{ square: 'h3', color: 'red' }], note: 'Red is the h-pawn, two steps from queening.' },
      7: { arrows: [{ from: 'c5', to: 'c6', color: 'green' }], squares: [{ square: 'h2', color: 'red' }], note: 'Red is the h-pawn, one step from queening.' },
    },
    completionText: paragraphs('Black queens and wins.', 'With your pawn one step further back, the threat to queen it came too late, so Black just ran.', 'The diagonal only works when both targets are within reach.'),
  },
  {
    id: 'reti-5',
    practiceEligible: true,
    keyMoves: [1],
    distinctnessNote: 'Real game: Lasker–Tarrasch, St Petersburg 1914. Kf5 is the only draw: the king heads for Black’s queenside pawns and stays close to its own.',
    startFen: '8/8/6K1/ppp5/7k/1P6/1P6/8 w - - 0 42',
    moves: ['g6f5', 'h4g3', 'f5e4', 'g3f2', 'e4d5', 'f2e3', 'd5c5', 'e3d3', 'c5b5', 'd3c2', 'b5a5', 'c2b3'],
    coachText: {
      1: paragraphs('A real game: Lasker against Tarrasch, St Petersburg 1914. You are White.', 'Black’s queenside pawns are dangerous, and your b-pawns need protecting.', 'Head diagonally toward both. This is the only drawing move.', 'Play Kf5.'),
      3: paragraphs('Keep going toward the queenside.', 'Play Ke4.'),
      5: paragraphs('Attack the c5 pawn.', 'Play Kd5.'),
      7: paragraphs('Take it.', 'Play Kxc5.'),
      9: paragraphs('Take the next one.', 'Play Kxb5.'),
      11: paragraphs('And the last.', 'Play Kxa5.'),
    },
    visuals: {
      1: { arrows: [{ from: 'g6', to: 'f5', color: 'green' }, { from: 'f5', to: 'c5', color: 'blue' }], squares: [{ square: 'b3', color: 'yellow' }], note: 'Blue is your route to Black’s pawns. Yellow is your own pawn.' },
      3: { arrows: [{ from: 'f5', to: 'e4', color: 'green' }], note: 'Green heads for the queenside.' },
      5: { arrows: [{ from: 'e4', to: 'd5', color: 'green' }], squares: [{ square: 'c5', color: 'red' }], note: 'Red is the next target.' },
      7: { arrows: [{ from: 'd5', to: 'c5', color: 'green' }], note: 'Green takes the pawn.' },
      9: { arrows: [{ from: 'c5', to: 'b5', color: 'green' }], note: 'Green takes the pawn.' },
      11: { arrows: [{ from: 'b5', to: 'a5', color: 'green' }], note: 'Green takes the pawn.' },
    },
    completionText: paragraphs('A draw, as Lasker played it.', 'Black’s king went after your pawns, but your king took all of Black’s.', 'The diagonal walk kept your king in touch with both wings.'),
  },
  {
    id: 'reti-6',
    practiceEligible: true,
    keyMoves: [1],
    learnerSide: 'black',
    distinctnessNote: 'Real game: Yates–Marshall, 1929. Kb2 is the only draw: the king gives up the a-pawn and heads for White’s f-pawn.',
    startFen: '8/8/8/8/pK6/8/5P2/1k6 b - - 0 60',
    moves: ['b1b2', 'b4a4', 'b2c3', 'f2f4', 'c3d4', 'f4f5', 'd4e5', 'f5f6', 'e5f6'],
    coachText: {
      1: paragraphs('A real game: Yates against Marshall, 1929. You are Black.', 'Your a-pawn will fall. What matters is where your king goes next.', 'Kb2 heads toward the f-pawn along the diagonal. This is the only drawing move.', 'Play Kb2.'),
      3: paragraphs('White took the a-pawn.', 'Keep heading for the f-pawn.', 'Play Kc3.'),
      5: paragraphs('The f-pawn is running.', 'Play Kd4.'),
      7: paragraphs('Step into its square.', 'Play Ke5.'),
      9: paragraphs('Take it.', 'Play Kxf6.'),
    },
    visuals: {
      1: { arrows: [{ from: 'b1', to: 'b2', color: 'green' }, { from: 'b2', to: 'f6', color: 'blue' }], squares: [{ square: 'f2', color: 'red' }], note: 'Blue is your route. Red is White’s f-pawn.' },
      3: { arrows: [{ from: 'b2', to: 'c3', color: 'green' }], squares: [{ square: 'f2', color: 'red' }], note: 'Red is the f-pawn.' },
      5: { arrows: [{ from: 'c3', to: 'd4', color: 'green' }], squares: [{ square: 'f4', color: 'red' }], note: 'Red is the f-pawn.' },
      7: { arrows: [{ from: 'd4', to: 'e5', color: 'green' }], squares: [{ square: 'f5', color: 'red' }], note: 'Red is the f-pawn.' },
      9: { arrows: [{ from: 'e5', to: 'f6', color: 'green' }], note: 'Green takes the pawn.' },
    },
    completionText: paragraphs('Bare kings: a draw.', 'Your king lost the a-pawn but was already on its way to the f-pawn.'),
  },
].map((scene, index, all) => ({
  name: 'The Réti Manoeuvre',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'reti-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
