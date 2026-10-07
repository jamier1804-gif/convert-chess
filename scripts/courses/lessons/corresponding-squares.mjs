// Corresponding Squares: when there is no simple opposition to take, every
// square the enemy king can reach still has one matching square for yours.
// Learn the pattern and answer each enemy move with its partner.
//
// Anchor: Rösch–Mast, 1995. White: Ke2, h2; Black: Ke4, f5, h3; White to
// move. Kd2 loses to Kf3; only Kf2 draws, and then White mirrors Black's king
// two files to the right on the same rank (Kd3-Kf3, Kd2-Kf2, Kd1-Kf1), every
// one an only move. Changed variable: Black's king on c3, where Kf2 loses and
// only Ke3 draws. Last scene: Black punishes Kd2 with Kf3. Every claim is
// checked by scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Every square the enemy king can reach has one matching square for yours: find the pattern and answer each move with its partner.';
const ANCHOR = '8/8/8/5p2/4k3/7p/4K2P/8 w - - 0 1';

export const correspondingSquaresScenes = [
  {
    id: 'corresponding-squares-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: Kd2 heads toward Black’s king, but Kf3 gets in and the h2 pawn falls.',
    startFen: ANCHOR,
    moves: ['e2d2', 'e4f3', 'd2e1', 'f3g2', 'e1e2', 'g2h2'],
    coachText: {
      1: paragraphs('Welcome to Corresponding Squares.', 'Sometimes there is no simple opposition to take, but each square the enemy king can reach still has one right answer for your king.', 'This is Rösch against Mast, 1995. You are White.', 'Black’s king wants f3, then g2, to win your h-pawn.', 'A natural idea is to step toward Black’s king. Test it.', 'Play Kd2.'),
      3: paragraphs('Black’s king reached f3.', 'Try to cover g2.', 'Play Ke1.'),
      5: paragraphs('Black’s king is on g2, attacking h2.', 'Play Ke2.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e2', to: 'd2', color: 'green' }, { from: 'e4', to: 'f3', color: 'red' }], squares: [{ square: 'h2', color: 'yellow' }], note: 'Red is the route Black’s king wants. Yellow is your pawn.' },
      3: { arrows: [{ from: 'd2', to: 'e1', color: 'green' }, { from: 'f3', to: 'g2', color: 'red' }], note: 'Red shows Black’s king heading for g2.' },
      5: { arrows: [{ from: 'e1', to: 'e2', color: 'green' }], squares: [{ square: 'h2', color: 'red' }], note: 'Red is your pawn, about to fall.' },
    },
    completionText: paragraphs('Black wins the h-pawn, and the game.', 'After Kd2, your king had no answer when Black’s king went to f3.'),
  },
  {
    id: 'corresponding-squares-2',
    keyMoves: [1, 3, 5, 7, 9],
    distinctnessNote: 'The fix: Kf2, then mirror Black’s king two files to the right on the same rank. Every one of these moves is the only draw.',
    startFen: ANCHOR,
    moves: ['e2f2', 'e4d3', 'f2f3', 'd3d2', 'f3f2', 'd2d1', 'f2f1', 'f5f4', 'f1f2', 'd1d2', 'f2f3', 'd2d3', 'f3f4'],
    coachText: {
      1: paragraphs('Same position.', 'Keep Black’s king off f3 and e3. This is the only drawing move.', 'Play Kf2.'),
      3: paragraphs('Black’s king went to d3.', 'Its partner square is f3: two files to the right, on the same rank. This is the only drawing move.', 'Play Kf3.'),
      5: paragraphs('Black’s king went to d2.', 'Answer with its partner, two files to the right. This is the only drawing move.', 'Play Kf2.'),
      7: paragraphs('Black’s king went to d1.', 'Same pattern. This is the only drawing move.', 'Play Kf1.'),
      9: paragraphs('Black tried a pawn move instead.', 'Step back up. This is the only drawing move.', 'Play Kf2.'),
      11: paragraphs('Black’s king went to d2 again.', 'Play Kf3.'),
      13: paragraphs('Take the pawn.', 'Play Kxf4.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e2', to: 'f2', color: 'green' }], squares: [{ square: 'f3', color: 'blue' }, { square: 'e3', color: 'blue' }], note: 'Blue shows the squares your king keeps from Black’s king.' },
      3: { arrows: [{ from: 'f2', to: 'f3', color: 'green' }], squares: [{ square: 'd3', color: 'yellow' }, { square: 'f3', color: 'blue' }], note: 'Yellow is Black’s king. Blue is its partner square.' },
      5: { arrows: [{ from: 'f3', to: 'f2', color: 'green' }], squares: [{ square: 'd2', color: 'yellow' }, { square: 'f2', color: 'blue' }], note: 'Yellow is Black’s king. Blue is its partner square.' },
      7: { arrows: [{ from: 'f2', to: 'f1', color: 'green' }], squares: [{ square: 'd1', color: 'yellow' }, { square: 'f1', color: 'blue' }], note: 'Yellow is Black’s king. Blue is its partner square.' },
      9: { arrows: [{ from: 'f1', to: 'f2', color: 'green' }], squares: [{ square: 'f4', color: 'red' }], note: 'Red is the pawn Black just pushed.' },
      11: { arrows: [{ from: 'f2', to: 'f3', color: 'green' }], squares: [{ square: 'f4', color: 'red' }], note: 'Red is the f4 pawn, your next target.' },
      13: { arrows: [{ from: 'f3', to: 'f4', color: 'green' }], note: 'Green takes the pawn.' },
    },
    refutations: {
      1: {
        e2d2: { text: paragraphs('You tested this already.', 'Black’s king goes to f3 and wins your h-pawn.'), reply: 'e4f3' },
      },
    },
    completionText: paragraphs('A draw.', 'Every time Black’s king moved, you answered with its partner square: two files to the right, on the same rank.', 'That is corresponding squares: find the pattern, then answer each move with its match.'),
  },
  {
    id: 'corresponding-squares-3',
    practiceEligible: true,
    keyMoves: [1],
    distinctnessNote: 'One variable changed: Black’s king starts on c3. Kf2 now loses; the partner of c3 is e3, and the same two-files pattern holds.',
    startFen: '8/8/8/5p2/8/2k4p/4K2P/8 w - - 0 1',
    moves: ['e2e3', 'c3c2', 'e3e2', 'c2c1', 'e2e1', 'c1b2', 'e1d2'],
    coachText: {
      1: paragraphs('One thing changed: Black’s king is on c3.', 'Going to f2 was right before, but here it loses.', 'Use the pattern: the partner of c3 is two files to the right, on the same rank. This is the only drawing move.', 'Play Ke3.'),
      3: paragraphs('Black’s king went to c2.', 'Its partner is e2.', 'Play Ke2.'),
      5: paragraphs('Black’s king went to c1.', 'Its partner is e1.', 'Play Ke1.'),
      7: paragraphs('Black’s king went to b2.', 'Its partner is d2.', 'Play Kd2.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e2', to: 'e3', color: 'green' }], squares: [{ square: 'c3', color: 'yellow' }, { square: 'e3', color: 'blue' }], note: 'Yellow is Black’s king. Blue is its partner square.' },
      3: { arrows: [{ from: 'e3', to: 'e2', color: 'green' }], squares: [{ square: 'c2', color: 'yellow' }, { square: 'e2', color: 'blue' }], note: 'Yellow is Black’s king. Blue is its partner square.' },
      5: { arrows: [{ from: 'e2', to: 'e1', color: 'green' }], squares: [{ square: 'c1', color: 'yellow' }, { square: 'e1', color: 'blue' }], note: 'Yellow is Black’s king. Blue is its partner square.' },
      7: { arrows: [{ from: 'e1', to: 'd2', color: 'green' }], squares: [{ square: 'b2', color: 'yellow' }, { square: 'd2', color: 'blue' }], note: 'Yellow is Black’s king. Blue is its partner square.' },
    },
    refutations: {
      1: {
        e2f2: { text: paragraphs('That was the answer when Black’s king stood on e4.', 'Here it loses: the map moves with the enemy king.'), reply: 'c3d2' },
      },
    },
    completionText: paragraphs('A draw.', 'The squares changed, but the pattern did not: two files to the right, on the same rank.', 'Do not memorise one square. Learn the map.'),
  },
  {
    id: 'corresponding-squares-4',
    practiceEligible: true,
    keyMoves: [1],
    learnerSide: 'black',
    distinctnessNote: 'The other side: after White’s Kd2, Black punishes the wrong square with Kf3, wins the h-pawn and queens.',
    startFen: '8/8/8/5p2/4k3/7p/3K3P/8 b - - 1 1',
    moves: ['e4f3', 'd2e1', 'f3g2', 'e1e2', 'g2h2', 'e2f2', 'f5f4', 'f2f3', 'h2g1', 'f3f4', 'h3h2', 'f4g3', 'h2h1q'],
    coachText: {
      1: paragraphs('Now you are Black, and White has just played Kd2.', 'White’s king is on the wrong square. Head for g2. This is the only winning move.', 'Play Kf3.'),
      3: paragraphs('Attack the h-pawn.', 'Play Kg2.'),
      5: paragraphs('Take it.', 'Play Kxh2.'),
      7: paragraphs('Push your f-pawn to keep White’s king busy.', 'Play f4.'),
      9: paragraphs('Clear the way for your h-pawn.', 'Play Kg1.'),
      11: paragraphs('White took on f4, but your h-pawn is free.', 'Play h2.'),
      13: paragraphs('Promote.', 'Play h1=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e4', to: 'f3', color: 'green' }, { from: 'f3', to: 'g2', color: 'blue' }], squares: [{ square: 'h2', color: 'red' }], note: 'Blue is your route to g2. Red is the target.' },
      3: { arrows: [{ from: 'f3', to: 'g2', color: 'green' }], squares: [{ square: 'h2', color: 'red' }], note: 'Red is the target.' },
      5: { arrows: [{ from: 'g2', to: 'h2', color: 'green' }], note: 'Green takes the pawn.' },
      7: { arrows: [{ from: 'f5', to: 'f4', color: 'green' }], note: 'Green pushes the f-pawn.' },
      9: { arrows: [{ from: 'h2', to: 'g1', color: 'green' }], squares: [{ square: 'h2', color: 'blue' }], note: 'Blue is your h-pawn’s next square.' },
      11: { arrows: [{ from: 'h3', to: 'h2', color: 'green' }], note: 'Green advances the pawn.' },
      13: { arrows: [{ from: 'h2', to: 'h1', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    completionText: paragraphs('You win.', 'One wrong square from White let your king through.', 'In these positions the defender has to find the partner square every move, and the attacker only needs one slip.'),
  },
].map((scene, index, all) => ({
  name: 'Corresponding Squares',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'corresponding-squares-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
