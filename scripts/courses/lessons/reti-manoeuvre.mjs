// The Réti Manoeuvre: a diagonal king move can approach two goals at once.
// White's king heads for Black's h-pawn and toward its own c-pawn at the same
// time, so Black cannot stop both threats.
//
// Follows a video lesson, line for line, as supplied by the course author.
// Réti's study (White Kh8, c6; Black Ka6, h5): c7? loses; Kg7! draws whether
// Black races the h-pawn, takes c6, or moves the king first. Last: the real
// games Lasker–Tarrasch and Yates–Marshall. Every claim is checked by
// scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Move the king diagonally toward both pawns: every step gets closer to both goals, so the opponent has to choose which threat to stop.';
const ANCHOR = '7K/8/k1P5/7p/8/8/8/8 w - - 0 1';
const go = (from, to, extra = {}) => ({ arrows: [{ from, to, color: 'green' }], ...extra });
const refuteC7 = { c6c7: { text: paragraphs('You tested this already.', 'Black’s king takes c7, and your king is too far from the h-pawn.'), reply: 'a6b7' } };

export const retiScenes = [
  {
    id: 'reti-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: c7 races the pawn, but Black’s king catches it, and White’s king is too far from the h-pawn.',
    startFen: ANCHOR,
    moves: ['c6c7', 'a6b7', 'h8g7', 'b7c7', 'g7g6', 'h5h4', 'g6g5', 'h4h3', 'g5g4', 'h3h2', 'g4g3', 'h2h1q'],
    betterMoves: {
      1: {
        h8g7: paragraphs('Kg7 is the only move that keeps the draw: it heads toward the h-pawn and toward your own c-pawn at the same time.', 'We will play it in the next example.', 'First, test the obvious pawn race. Play c7.'),
      },
    },
    coachText: {
      1: paragraphs('Welcome to Réti’s Double Threat, from his famous 1921 study.', 'It looks as if White is too slow in both races.', 'Your king stands outside the h-pawn’s square, so a straight chase fails.', 'It is also far from your own pawn, while Black’s king is right next to it.', 'Yet White can draw, with an idea that shows how strong the king is in an endgame.', 'First, test the obvious pawn race.', 'Play c7.'),
      3: paragraphs('Black’s king steps to b7 and will take the pawn next move.', 'Turn back and chase the h-pawn.', 'Play Kg7.'),
      5: paragraphs('The c-pawn is gone, so the race against the h-pawn is all that is left.', 'Play Kg6.'),
      7: paragraphs('Your king is still one step outside the pawn’s square.', 'Play Kg5.'),
      9: paragraphs('Still one step behind.', 'Play Kg4.'),
      11: paragraphs('Too late: the pawn queens next move.', 'Play Kg3.'),
    },
    visuals: {
      1: go('c6', 'c7', { arrows: [{ from: 'c6', to: 'c7', color: 'green' }, { from: 'a6', to: 'b7', color: 'red' }], note: 'Red shows Black’s king catching the pawn.' }),
      3: go('h8', 'g7'),
      5: go('g7', 'g6', { arrows: [{ from: 'g7', to: 'g6', color: 'green' }, { from: 'h5', to: 'h1', color: 'red' }], note: 'Red is the h-pawn’s road.' }),
      7: go('g6', 'g5'),
      9: go('g5', 'g4'),
      11: go('g4', 'g3', { squares: [{ square: 'h1', color: 'red' }], note: 'Red is the promotion square.' }),
    },
    completionText: paragraphs('Black queens and wins.', 'The direct push committed White to one task, and that task failed.', 'Your king was one tempo short of catching the h-pawn.', 'White needs one move that serves two plans.'),
  },
  {
    id: 'reti-2',
    keyMoves: [1],
    distinctnessNote: 'The fix: Kg7 heads for the h-pawn and toward the c-pawn at once. If Black races the h-pawn, Kf6, Ke6 and Kd7 support c7, and both sides queen.',
    startFen: ANCHOR,
    moves: ['h8g7', 'h5h4', 'g7f6', 'h4h3', 'f6e6', 'h3h2', 'c6c7', 'a6b7', 'e6d7', 'h2h1q', 'c7c8q'],
    coachText: {
      1: paragraphs('Same position.', 'Do not choose between the two pawns: move your king diagonally.', 'Each diagonal step brings it closer to the h-pawn’s square and closer to your own pawn at the same time.', 'Your king has two jobs: catch Black’s pawn, or get close enough to help yours queen.', 'This is the only drawing move.', 'Play Kg7.'),
      3: paragraphs('Black pushed the h-pawn.', 'Keep moving diagonally: from f6 your king can still turn toward either pawn.', 'Play Kf6.'),
      5: paragraphs('Black keeps racing, and now the h-pawn is too far ahead to catch.', 'So drop the first job and switch to the second: help your pawn.', 'Play Ke6.'),
      7: paragraphs('Push your pawn now: your king will be in time to support it.', 'Play c7.'),
      9: paragraphs('Black’s king reached b7, attacking your pawn.', 'Step next to it: from d7 your king protects the pawn and the queening square.', 'Play Kd7.'),
      11: paragraphs('Black queened, and so do you, with check.', 'Play c8=Q+.'),
    },
    visuals: {
      1: go('h8', 'g7', { arrows: [{ from: 'h8', to: 'g7', color: 'green' }, { from: 'g7', to: 'd7', color: 'blue' }], note: 'Blue shows your king’s road, heading toward both pawns.' }),
      3: go('g7', 'f6'),
      5: go('f6', 'e6'),
      7: go('c6', 'c7'),
      9: go('e6', 'd7', { squares: [{ square: 'c8', color: 'blue' }], note: 'Blue is c8, which your king now covers.' }),
      11: go('c7', 'c8'),
    },
    refutations: { 1: refuteC7 },
    completionText: paragraphs('Both sides have a queen: a draw.', 'Your king’s route kept both plans alive until Black committed, and then it took the plan that worked.'),
  },
  {
    id: 'reti-3',
    distinctnessNote: 'If Black uses the king sooner and takes c6, White’s king switches jobs: Kf4, Kg3 and Kxh2 catch the h-pawn.',
    startFen: ANCHOR,
    moves: ['h8g7', 'h5h4', 'g7f6', 'a6b6', 'f6e5', 'b6c6', 'e5f4', 'h4h3', 'f4g3', 'h3h2', 'g3h2'],
    coachText: {
      1: paragraphs('Same position.', 'Play Kg7.'),
      3: paragraphs('Black pushed the h-pawn.', 'Keep moving diagonally.', 'Play Kf6.'),
      5: paragraphs('This time Black’s king attacks your pawn from b6.', 'Now comes the key move.', 'From e5, your king threatens two things at once: stepping into the h-pawn’s square on f4, or stepping next to your pawn on d6.', 'Black cannot stop both.', 'Play Ke5.'),
      7: paragraphs('Black took your pawn, but spent a move doing it.', 'Now the other plan works: your king steps into the h-pawn’s square.', 'Play Kf4.'),
      9: paragraphs('You are inside the square now.', 'Play Kg3.'),
      11: paragraphs('Take the last pawn.', 'Play Kxh2.'),
    },
    visuals: {
      1: go('h8', 'g7'),
      3: go('g7', 'f6'),
      5: go('f6', 'e5', { squares: [{ square: 'f4', color: 'blue' }, { square: 'd6', color: 'blue' }], note: 'Blue shows the two squares your king threatens to reach.' }),
      7: go('e5', 'f4', { arrows: [{ from: 'e5', to: 'f4', color: 'green' }, { from: 'f4', to: 'g3', color: 'blue' }], note: 'Blue shows your king catching the h-pawn.' }),
      9: go('f4', 'g3'),
      11: go('g3', 'h2'),
    },
    refutations: { 1: refuteC7 },
    completionText: paragraphs('Bare kings: a draw.', 'Taking your pawn cost Black exactly the time your king needed to catch the h-pawn.'),
  },
  {
    id: 'reti-4',
    distinctnessNote: 'If Black brings the king to b6 and then races the h-pawn, Ke5, Kd6, c7 and Kd7 reach the same two-way threat, and both sides queen.',
    startFen: ANCHOR,
    moves: ['h8g7', 'h5h4', 'g7f6', 'a6b6', 'f6e5', 'h4h3', 'e5d6', 'h3h2', 'c6c7', 'b6b7', 'd6d7', 'h2h1q', 'c7c8q'],
    coachText: {
      1: paragraphs('Same position.', 'Play Kg7.'),
      3: paragraphs('Keep both plans alive.', 'Play Kf6.'),
      5: paragraphs('Black’s king came to b6 again.', 'Play the key move: from e5 you threaten both pawns.', 'Play Ke5.'),
      7: paragraphs('This time Black raced the h-pawn instead of taking yours.', 'So take the other road: step next to your pawn.', 'Play Kd6.'),
      9: paragraphs('Your king protects c7, so push.', 'Play c7.'),
      11: paragraphs('Black’s king came to b7.', 'Cover the queening square.', 'Play Kd7.'),
      13: paragraphs('Black queened, and so do you, with check.', 'Play c8=Q+.'),
    },
    visuals: {
      1: go('h8', 'g7'),
      3: go('g7', 'f6'),
      5: go('f6', 'e5', { squares: [{ square: 'f4', color: 'blue' }, { square: 'd6', color: 'blue' }], note: 'Blue shows the two squares your king threatens to reach.' }),
      7: go('e5', 'd6'),
      9: go('c6', 'c7'),
      11: go('d6', 'd7', { squares: [{ square: 'c8', color: 'blue' }], note: 'Blue is c8, which your king now covers.' }),
      13: go('c7', 'c8'),
    },
    refutations: { 1: refuteC7 },
    completionText: paragraphs('Both sides have a queen: a draw.', 'From e5 your king had an answer to each of Black’s plans.'),
  },
  {
    id: 'reti-5',
    practiceEligible: true,
    distinctnessNote: 'If Black moves the king first, Kf6, Ke5 and Kd6 protect c7; Black cannot take it, and both sides queen.',
    startFen: ANCHOR,
    moves: ['h8g7', 'a6b6', 'g7f6', 'h5h4', 'f6e5', 'h4h3', 'e5d6', 'h3h2', 'c6c7', 'h2h1q', 'c7c8q'],
    coachText: {
      1: paragraphs('Same position.', 'Play Kg7.'),
      3: paragraphs('Black moved the king to b6 first, attacking your pawn.', 'The same logic applies: keep moving diagonally.', 'Play Kf6.'),
      5: paragraphs('Black pushed the h-pawn.', 'Play the same key move: from e5 you threaten both pawns.', 'Play Ke5.'),
      7: paragraphs('Black kept racing.', 'Step next to your pawn.', 'Play Kd6.'),
      9: paragraphs('Push.', 'Black cannot take the pawn on c7, because your king protects it.', 'Play c7.'),
      11: paragraphs('Black queened, and so do you.', 'Play c8=Q.'),
    },
    visuals: {
      1: go('h8', 'g7'),
      3: go('g7', 'f6'),
      5: go('f6', 'e5', { squares: [{ square: 'f4', color: 'blue' }, { square: 'd6', color: 'blue' }], note: 'Blue shows the two squares your king threatens to reach.' }),
      7: go('e5', 'd6'),
      9: go('c6', 'c7'),
      11: go('c7', 'c8'),
    },
    refutations: { 1: refuteC7 },
    completionText: paragraphs('Both sides have a queen: a draw.', 'That is the Réti manoeuvre: a diagonal king walk that keeps two threats going with every step.', 'Note the king’s path: g7, f6, e5.', 'In the endgame a king can pursue two aims at once and reach its goal by more than one route.'),
  },
  {
    id: 'reti-6',
    practiceEligible: true,
    keyMoves: [1],
    distinctnessNote: 'Real game: Lasker–Tarrasch, St Petersburg 1914. Kf5 is the only draw: the king heads for Black’s queenside pawns and stays close to its own.',
    startFen: '8/8/6K1/ppp5/7k/1P6/1P6/8 w - - 0 42',
    moves: ['g6f5', 'h4g3', 'f5e4', 'g3f2', 'e4d5', 'f2e3', 'd5c5', 'e3d3', 'c5b5', 'd3c2', 'b5a5', 'c2b3'],
    coachText: {
      1: paragraphs('A real game: Lasker against Tarrasch, St Petersburg 1914. You are White.', 'Black’s queenside pawns are dangerous, and your b-pawns need protecting.', 'Head diagonally toward both. This is the only drawing move.', 'Play Kf5.'),
      3: paragraphs(
        'Black’s king is going after your b-pawns.',
        'Keep heading diagonally toward the queenside.',
        'Play Ke4.',
      ),
      5: paragraphs(
        'Black’s king is still a couple of moves from your pawns.',
        'Attack the c5 pawn: nothing defends it.',
        'Play Kd5.',
      ),
      7: paragraphs(
        'Black’s king is coming for your b-pawns.',
        'Take c5.',
        'Play Kxc5.',
      ),
      9: paragraphs(
        'Black’s king is one step from your pawns.',
        'Take the next one: b5 is unprotected too.',
        'Play Kxb5.',
      ),
      11: paragraphs(
        'Black’s king is about to take b3.',
        'Take the last pawn first.',
        'Play Kxa5.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'g6', to: 'f5', color: 'green' }, { from: 'f5', to: 'c5', color: 'blue' }], note: 'Blue is your route to Black’s pawns.' },
      3: { arrows: [{ from: 'f5', to: 'e4', color: 'green' }], note: 'Green heads for the queenside.' },
      5: { arrows: [{ from: 'e4', to: 'd5', color: 'green' }] },
      7: { arrows: [{ from: 'd5', to: 'c5', color: 'green' }], note: 'Green takes the pawn.' },
      9: { arrows: [{ from: 'c5', to: 'b5', color: 'green' }], note: 'Green takes the pawn.' },
      11: { arrows: [{ from: 'b5', to: 'a5', color: 'green' }], note: 'Green takes the pawn.' },
    },
    completionText: paragraphs('A draw, as Lasker played it.', 'Black’s king went after your pawns, but your king took all of Black’s.', 'The diagonal walk kept your king in touch with both wings.'),
  },
  {
    id: 'reti-7',
    practiceEligible: true,
    keyMoves: [1],
    learnerSide: 'black',
    distinctnessNote: 'Real game: Yates–Marshall, 1929. Kb2 is the only draw: the king gives up the a-pawn and heads for White’s f-pawn.',
    startFen: '8/8/8/8/pK6/8/5P2/1k6 b - - 0 60',
    moves: ['b1b2', 'b4a4', 'b2c3', 'f2f4', 'c3d4', 'f4f5', 'd4e5', 'f5f6', 'e5f6'],
    coachText: {
      1: paragraphs('You are Black. Your a-pawn will fall; what matters is where your king goes next.', 'Kb2 heads toward the f-pawn along the diagonal. This is the only drawing move.', 'Play Kb2.'),
      3: paragraphs('White took the a-pawn.', 'Keep heading for the f-pawn.', 'Play Kc3.'),
      5: paragraphs(
        'The f-pawn is running, but your king is closing in on the diagonal.',
        'Play Kd4.',
      ),
      7: paragraphs(
        'Step into the pawn’s square: from there your king catches it.',
        'Play Ke5.',
      ),
      9: paragraphs(
        'Your king reached the pawn just in time.',
        'Take it.',
        'Play Kxf6.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'b1', to: 'b2', color: 'green' }, { from: 'b2', to: 'f6', color: 'blue' }], note: 'Blue is your route.' },
      3: { arrows: [{ from: 'b2', to: 'c3', color: 'green' }] },
      5: { arrows: [{ from: 'c3', to: 'd4', color: 'green' }] },
      7: { arrows: [{ from: 'd4', to: 'e5', color: 'green' }] },
      9: { arrows: [{ from: 'e5', to: 'f6', color: 'green' }], note: 'Green takes the pawn.' },
    },
    completionText: paragraphs('Bare kings: a draw.', 'Your king lost the a-pawn but was already on its way to the f-pawn.'),
  },
].map((scene, index, all) => ({
  name: 'Réti’s Double Threat',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'reti-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
