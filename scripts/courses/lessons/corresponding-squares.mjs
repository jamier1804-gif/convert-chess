// Corresponding Squares: squares of mutual zugzwang. When the enemy king
// steps onto its square, your king must be able to step onto yours; so keep
// access to your square, and do not enter it too early.
//
// Follows a video lesson, line for line, as supplied by the course author.
// First example (f6 <-> d5): the mutual zugzwang with each side to move, then
// kings on g6 and c5, where the side to move forces the other onto its square
// first (Kf7! / Kd4!). Second example (e3 <-> d5), the locked structure
// 8/8/4k2p/p5pP/Pp1Pp1P1/1P6/4K3/8 w: Ke3? Kd5! loses; Kd2 Kd5? Ke3! wins;
// Kd2 Kf6? Ke3! wins; Kd2 Kd6! Ke2! repeats. Last: Rösch–Mast, 1995, a real
// game with many corresponding squares.
//
// The locked structure has 12 pieces, beyond the tablebase, so its scenes
// carry skipGate: their lines come from the course author. Every other scene
// goes through scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Related squares, often called corresponding squares, are squares of mutual zugzwang: keep access to your square, and make the enemy king step onto its square first.';
const SETUP = '8/8/4p1K1/2k1P3/8/8/8/8';
const LOCKED = '8/8/4k2p/p5pP/Pp1Pp1P1/1P6/4K3/8 w - - 0 1';
const RÖSCH_MAST = '8/8/8/5p2/4k3/7p/4K2P/8 w - - 0 1';

const pair = (a, b) => [{ square: a, color: 'yellow' }, { square: b, color: 'yellow' }];

export const correspondingSquaresScenes = [
  {
    id: 'corresponding-squares-1',
    learnerSide: 'black',
    distinctnessNote: 'Mutual zugzwang, White to move: White has to leave f6 with Kg5, Black takes e5 and queens.',
    startFen: '8/8/4p3/3kP1K1/8/8/8/8 b - - 1 1',
    moves: ['d5e5', 'g5g4', 'e5e4', 'g4g3', 'e4e3', 'g3g2', 'e6e5', 'g2g3', 'e5e4', 'g3g2', 'e3d2', 'g2f2', 'e4e3', 'f2f3', 'e3e2', 'f3f2', 'e2e1q'],
    coachText: {
      1: paragraphs('Welcome to Corresponding Squares.', 'Related squares, often called corresponding squares, are squares of mutual zugzwang: positions where whoever has to move loses.', 'White’s king was on f6 and yours on d5, each defending its own pawn and attacking the other.', 'This is a clear example of a mutual zugzwang: neither side wants it to be their turn.', 'White had to move, stepped away to g5, and left e5 undefended. You are Black.', 'Play Kxe5.'),
      3: paragraphs('You won the pawn, and now your king leads your own pawn home.', 'Keep your king in front of it.', 'Play Ke4.'),
      5: paragraphs('Stay in front of the pawn, so White’s king can never block it.', 'Play Ke3.'),
      7: paragraphs('Your king has cleared the way. Now the pawn can follow.', 'Play e5.'),
      9: paragraphs(
        'White’s king is still stuck on the g-file.',
        'Keep pushing.',
        'Play e4.',
      ),
      11: paragraphs('Cover the squares in front of your pawn, so White’s king cannot get in front of it.', 'Play Kd2.'),
      13: paragraphs(
        'Your king on d2 covers e1, e2 and e3.',
        'Push with check.',
        'Play e3+.',
      ),
      15: paragraphs('One more step: your king guards the queening square.', 'Play e2.'),
      17: paragraphs(
        'Promote, with check.',
        'Play e1=Q+.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'd5', to: 'e5', color: 'green' }], squares: [{ square: 'f6', color: 'yellow' }], note: 'Yellow is f6, the square White had to leave.' },
      3: { arrows: [{ from: 'e5', to: 'e4', color: 'green' }] },
      5: { arrows: [{ from: 'e4', to: 'e3', color: 'green' }], squares: [{ square: 'e1', color: 'yellow' }], note: 'Yellow is the promotion square.' },
      7: { arrows: [{ from: 'e6', to: 'e5', color: 'green' }], note: 'Green advances the pawn.' },
      9: { arrows: [{ from: 'e5', to: 'e4', color: 'green' }], note: 'Green advances the pawn.' },
      11: { arrows: [{ from: 'e3', to: 'd2', color: 'green' }], squares: [{ square: 'e1', color: 'blue' }, { square: 'e2', color: 'blue' }], note: 'Blue shows the squares your king covers.' },
      13: { arrows: [{ from: 'e4', to: 'e3', color: 'green' }] },
      15: { arrows: [{ from: 'e3', to: 'e2', color: 'green' }], note: 'Green advances the pawn.' },
      17: { arrows: [{ from: 'e2', to: 'e1', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    completionText: paragraphs('You win.', 'White lost only because it was White’s turn: it had to leave f6, and e5 fell.', 'In mutual zugzwang, the side to move loses.'),
  },
  {
    id: 'corresponding-squares-2',
    distinctnessNote: 'The same mutual zugzwang with Black to move: Black has to leave d5 with Kc6, White takes e6 and queens.',
    startFen: '8/8/2k1pK2/4P3/8/8/8/8 w - - 1 2',
    moves: ['f6e6', 'c6c7', 'e6f7', 'c7d7', 'e5e6', 'd7d6', 'e6e7', 'd6d7', 'e7e8q'],
    coachText: {
      1: paragraphs('Same board, but this time Black had to move.', 'The result reverses: Black had to leave d5, its king went to c6, and now e6 has no defender.', 'You are White.', 'Play Kxe6.'),
      3: paragraphs('Now your pawn runs, and your king guards its road.', 'Play Kf7.'),
      5: paragraphs('Push with check.', 'Play e6+.'),
      7: paragraphs('Your king guards the queening square.', 'Play e7.'),
      9: paragraphs(
        'Promote, with check.',
        'Play e8=Q+.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'f6', to: 'e6', color: 'green' }], squares: [{ square: 'd5', color: 'yellow' }], note: 'Yellow is the square Black had to leave.' },
      3: { arrows: [{ from: 'e6', to: 'f7', color: 'green' }], squares: [{ square: 'e7', color: 'blue' }, { square: 'e8', color: 'blue' }], note: 'Blue shows the squares your king will cover.' },
      5: { arrows: [{ from: 'e5', to: 'e6', color: 'green' }] },
      7: { arrows: [{ from: 'e6', to: 'e7', color: 'green' }], squares: [{ square: 'e8', color: 'blue' }], note: 'Blue is the queening square, covered by your king.' },
      9: { arrows: [{ from: 'e7', to: 'e8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    completionText: paragraphs('You win.', 'Same board, opposite result: in mutual zugzwang, the side to move loses.'),
  },
  {
    id: 'corresponding-squares-3',
    keyMoves: [1, 3],
    distinctnessNote: 'Kings on g6 and c5, White to move. f6 and d5 correspond: White attacks e6 from f7, forces Black onto d5, and only then steps onto f6.',
    startFen: `${SETUP} w - - 0 1`,
    moves: ['g6f7', 'c5d5', 'f7f6', 'd5c6', 'f6e6', 'c6c7', 'e6f7', 'c7d7', 'e5e6', 'd7d6', 'e6e7', 'd6d7', 'e7e8q'],
    coachText: {
      1: paragraphs('Now the kings start on g6 and c5, and it is your move.', 'f6 and d5 are corresponding squares: whenever White plays king to f6, Black has to respond with king to d5, and whenever Black plays king to d5, White has to respond with king to f6.', 'Going to f6 now lets Black answer on d5, and you would be the one to move.', 'Attack e6 from f7 instead: Black has to defend it.', 'Play Kf7.'),
      3: paragraphs('Black defended e6 by stepping onto d5.', 'Now step onto f6: the mutual zugzwang, with Black to move.', 'Play Kf6.'),
      5: paragraphs('Black had to leave d5, and e6 has no defender.', 'Take the pawn.', 'Play Kxe6.'),
      7: paragraphs(
        'Black’s king is too far away to stop the pawn.',
        'Step to f7, so your king guards its road.',
        'Play Kf7.',
      ),
      9: paragraphs('Push with check.', 'Play e6+.'),
      11: paragraphs('Your king guards the queening square.', 'Play e7.'),
      13: paragraphs(
        'Promote, with check.',
        'Play e8=Q+.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'g6', to: 'f7', color: 'green' }], squares: [...pair('f6', 'd5')] },
      3: { arrows: [{ from: 'f7', to: 'f6', color: 'green' }], note: 'Black is on d5, so you step onto f6 second.' },
      5: { arrows: [{ from: 'f6', to: 'e6', color: 'green' }], note: 'Green takes the pawn.' },
      7: { arrows: [{ from: 'e6', to: 'f7', color: 'green' }], squares: [{ square: 'e7', color: 'blue' }, { square: 'e8', color: 'blue' }], note: 'Blue shows the squares your king will cover.' },
      9: { arrows: [{ from: 'e5', to: 'e6', color: 'green' }] },
      11: { arrows: [{ from: 'e6', to: 'e7', color: 'green' }], squares: [{ square: 'e8', color: 'blue' }], note: 'Blue is the queening square, covered by your king.' },
      13: { arrows: [{ from: 'e7', to: 'e8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        g6f6: { text: paragraphs('Black answers on d5, and now you are the one who has to move.'), reply: 'c5d5' },
      },
    },
    completionText: paragraphs('You win.', 'You did not rush onto f6.', 'You forced Black onto d5 first, then stepped onto f6 with Black to move.'),
  },
  {
    id: 'corresponding-squares-4',
    practiceEligible: true,
    keyMoves: [1, 3],
    learnerSide: 'black',
    distinctnessNote: 'Same kings, Black to move: the same idea in reverse. Kd4 attacks e5 and forces White onto f6, then Kd5.',
    startFen: `${SETUP} b - - 0 1`,
    moves: ['c5d4', 'g6f6', 'd4d5', 'f6g5', 'd5e5', 'g5g4', 'e5e4', 'g4g3', 'e4e3', 'g3g2', 'e6e5', 'g2g3', 'e5e4', 'g3g2', 'e3d2', 'g2f2', 'e4e3', 'f2f3', 'e3e2', 'f3f2', 'e2e1q'],
    coachText: {
      1: paragraphs('Same kings, but now it is Black’s move. You are Black.', 'Going to d5 now lets White answer on f6, and you would be the one to move.', 'Attack e5 from d4 instead: White has to defend it.', 'Play Kd4.'),
      3: paragraphs('White defended e5 by stepping onto f6.', 'Now step onto d5: the mutual zugzwang, with White to move.', 'Play Kd5.'),
      5: paragraphs('White had to leave f6, and e5 has no defender.', 'Take the pawn.', 'Play Kxe5.'),
      7: paragraphs(
        'White’s king cannot get in front of your pawn.',
        'Lead the pawn with your king.',
        'Play Ke4.',
      ),
      9: paragraphs(
        'Stay in front of the pawn: White’s king can never block it.',
        'Play Ke3.',
      ),
      11: paragraphs('Now the pawn can follow.', 'Play e5.'),
      13: paragraphs(
        'White’s king is still stuck on the g-file.',
        'Keep pushing.',
        'Play e4.',
      ),
      15: paragraphs('Cover the squares in front of your pawn.', 'Play Kd2.'),
      17: paragraphs('Push with check.', 'Play e3+.'),
      19: paragraphs(
        'One more step: your king guards e1.',
        'Play e2.',
      ),
      21: paragraphs(
        'Promote, with check.',
        'Play e1=Q+.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'c5', to: 'd4', color: 'green' }], squares: [...pair('f6', 'd5')] },
      3: { arrows: [{ from: 'd4', to: 'd5', color: 'green' }], note: 'White is on f6, so you step onto d5 second.' },
      5: { arrows: [{ from: 'd5', to: 'e5', color: 'green' }], note: 'Green takes the pawn.' },
      7: { arrows: [{ from: 'e5', to: 'e4', color: 'green' }] },
      9: { arrows: [{ from: 'e4', to: 'e3', color: 'green' }], squares: [{ square: 'e1', color: 'yellow' }], note: 'Yellow is the promotion square.' },
      11: { arrows: [{ from: 'e6', to: 'e5', color: 'green' }], note: 'Green advances the pawn.' },
      13: { arrows: [{ from: 'e5', to: 'e4', color: 'green' }], note: 'Green advances the pawn.' },
      15: { arrows: [{ from: 'e3', to: 'd2', color: 'green' }], squares: [{ square: 'e1', color: 'blue' }, { square: 'e2', color: 'blue' }], note: 'Blue shows the squares your king covers.' },
      17: { arrows: [{ from: 'e4', to: 'e3', color: 'green' }] },
      19: { arrows: [{ from: 'e3', to: 'e2', color: 'green' }], note: 'Green advances the pawn.' },
      21: { arrows: [{ from: 'e2', to: 'e1', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        c5d5: { text: paragraphs('White answers on f6, and now you are the one who has to move.'), reply: 'g6f6' },
      },
    },
    completionText: paragraphs('You win.', 'The same idea in reverse: force the enemy king onto its square first, then step onto yours.'),
  },
  {
    id: 'corresponding-squares-5',
    skipGate: true,
    // Learner-POV result of the final position: Black queens. No sceneRole:
    // lessonGate.test.ts requires verified==='tablebase' for any line with a
    // sceneRole, and this 12-piece start cannot be tablebase-verified.
    expectedResult: 'loss',
    distinctnessNote: 'Second example, e3 <-> d5. Ke3 looks like an improvement, but Kd5 leaves White to move in mutual zugzwang; d4 falls and Black queens.',
    startFen: LOCKED,
    moves: ['e2e3', 'e6d5', 'e3d2', 'd5d4', 'd2e2', 'e4e3', 'e2f3', 'd4d3', 'f3g2', 'e3e2', 'g2f2', 'd3d2', 'f2f3', 'e2e1q'],
    betterMoves: {
      1: {
        e2d2: paragraphs('Kd2 is a good move: it keeps the draw.', 'From the second rank you keep access to e3, and you step onto it only after Black’s king has gone to d5. The next example shows it.', 'First, test Ke3. Play Ke3.'),
        e2f2: paragraphs('Kf2 is a good move: it keeps the draw.', 'From the second rank you keep access to e3, and you step onto it only after Black’s king has gone to d5. The next example shows the same idea with Kd2.', 'First, test Ke3. Play Ke3.'),
      },
    },
    coachText: {
      1: paragraphs('A new position. The pawn chains are fixed, so only the kings can fight.', 'The corresponding squares here are e3 and d5: from e3 your king attacks e4, and from d5 Black’s king guards it and attacks your d4 pawn.', 'Whenever White’s king goes to e3, Black needs to be able to answer on d5.', 'Ke3 looks like an improvement. Test it.', 'Play Ke3.'),
      3: paragraphs('Black answered on d5. Both kings are on their squares, and it is your move.', 'Every king move leaves e3, and then nothing defends d4.', 'Play Kd2.'),
      5: paragraphs('Black took d4, and its e-pawn is free.', 'Play Ke2.'),
      7: paragraphs('Black’s e-pawn is running, supported by its king.', 'Play Kf3.'),
      9: paragraphs('Black’s king guards the pawn’s road.', 'Play Kg2.'),
      11: paragraphs('Too late.', 'Play Kf2.'),
      13: paragraphs('Black is about to queen.', 'Play Kf3.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e2', to: 'e3', color: 'green' }], squares: [{ square: 'd5', color: 'yellow' }], note: 'Yellow is d5, Black’s answer to e3.' },
      3: { arrows: [{ from: 'e3', to: 'd2', color: 'green' }, { from: 'd5', to: 'd4', color: 'red' }], note: 'Red is Black’s capture.' },
      5: { arrows: [{ from: 'd2', to: 'e2', color: 'green' }, { from: 'e4', to: 'e1', color: 'red' }], note: 'Red is the road of Black’s e-pawn.' },
      7: { arrows: [{ from: 'e2', to: 'f3', color: 'green' }] },
      9: { arrows: [{ from: 'f3', to: 'g2', color: 'green' }], squares: [{ square: 'e2', color: 'blue' }], note: 'Blue is the square Black’s king guards.' },
      11: { arrows: [{ from: 'g2', to: 'f2', color: 'green' }], squares: [{ square: 'e1', color: 'red' }], note: 'Red is the promotion square.' },
      13: { arrows: [{ from: 'f2', to: 'f3', color: 'green' }], squares: [{ square: 'e1', color: 'red' }], note: 'Red is the promotion square.' },
    },
    completionText: paragraphs('Black queens and wins.', 'You stepped onto e3 too early, so Black answered on d5 and left you to move.', 'Then your king had to leave e3, and d4 fell.'),
  },
  {
    id: 'corresponding-squares-6',
    skipGate: true,
    // Stockfish 18, 45 s: Kf2/Kd2 0.00 d110. Best play draws; the scripted Black
    // reply (...Kd5 too early) is a mistake. Text fix is a later stage (CC-024).
    expectedResult: 'draw',
    distinctnessNote: 'Kd2 waits on the second rank with access to e3. Black’s …Kd5 is a mistake (…Kd6 draws); Ke3 then reverses the zugzwang, White wins e4 and queens.',
    startFen: LOCKED,
    moves: ['e2d2', 'e6d5', 'd2e3', 'd5e6', 'e3e4', 'e6f6', 'd4d5', 'f6e7', 'e4e5', 'e7d7', 'd5d6', 'd7c6', 'e5e6', 'c6c5', 'd6d7', 'c5c6', 'd7d8q'],
    // The ply-1 coach text says both d2 and f2 are fine.
    acceptedMoves: { 1: ['e2d2', 'e2f2'] },
    coachText: {
      1: paragraphs('Same position.', 'No matter where your king goes, it needs access to e3. Both d2 and f2 are fine.', 'Stay on the second rank: from there you can step onto e3 the moment Black’s king lands on d5.', 'Play Kd2.'),
      3: paragraphs('Black stepped onto d5 too early.', 'Now step onto e3: the same placement that lost for you, but this time Black has the move.', 'Play Ke3.'),
      5: paragraphs('Black had to leave d5, and e4 has no defender.', 'Take the pawn.', 'Play Kxe4.'),
      7: paragraphs(
        'Your d-pawn is free, and Black’s king is on the wrong side of it.',
        'Push.',
        'Play d5.',
      ),
      9: paragraphs(
        'Black’s king is coming back to stop the pawn.',
        'Support it with your king.',
        'Play Ke5.',
      ),
      11: paragraphs(
        'Black’s king stands in the pawn’s path, but your king supports d6.',
        'Keep pushing.',
        'Play d6.',
      ),
      13: paragraphs(
        'Black’s king attacks the pawn from c6.',
        'From e6 your king protects it and guards d7.',
        'Play Ke6.',
      ),
      15: paragraphs(
        'Push: on d7 the pawn is protected by your king.',
        'Play d7.',
      ),
      17: paragraphs(
        'Black’s king cannot stop it.',
        'Promote.',
        'Play d8=Q.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'e2', to: 'd2', color: 'green' }], squares: pair('e3', 'd5'), note: 'Yellow is the pair. From d2 you keep access to e3.' },
      3: { arrows: [{ from: 'd2', to: 'e3', color: 'green' }] },
      5: { arrows: [{ from: 'e3', to: 'e4', color: 'green' }], note: 'Green takes the pawn.' },
      7: { arrows: [{ from: 'd4', to: 'd5', color: 'green' }, { from: 'd5', to: 'd8', color: 'blue' }], note: 'Blue is your pawn’s road.' },
      9: { arrows: [{ from: 'e4', to: 'e5', color: 'green' }], squares: [{ square: 'd6', color: 'blue' }], note: 'Blue is the square your king covers next.' },
      11: { arrows: [{ from: 'd5', to: 'd6', color: 'green' }], note: 'Green advances the pawn.' },
      13: { arrows: [{ from: 'e5', to: 'e6', color: 'green' }], squares: [{ square: 'd7', color: 'blue' }], note: 'Blue is the square your king covers.' },
      15: { arrows: [{ from: 'd6', to: 'd7', color: 'green' }], squares: [{ square: 'd8', color: 'yellow' }], note: 'Yellow is the promotion square.' },
      17: { arrows: [{ from: 'd7', to: 'd8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    completionText: paragraphs('You win, but only because Black went wrong: …Kd5 stepped onto d5 too early.', 'With …Kd6 (later in this lesson) Black holds the draw.', 'You kept access to e3 and stepped onto it only after Black took d5, so Black had to leave d5 and e4 fell.'),
  },
  {
    id: 'corresponding-squares-7',
    skipGate: true,
    // Stockfish 18, 45 s: Kd2/Kf2 0.00 d112. Best play draws; the scripted Black
    // reply (...Kf6) is a mistake. Text fix is a later stage (CC-025).
    expectedResult: 'draw',
    distinctnessNote: 'After Kd2, Black goes to f6: a huge mistake. After Ke3 Black can no longer reach d5, so e4 falls.',
    startFen: LOCKED,
    moves: ['e2d2', 'e6f6', 'd2e3', 'f6e6', 'e3e4', 'e6f6', 'd4d5', 'f6e7', 'e4e5', 'e7d7', 'd5d6', 'd7c6', 'e5e6', 'c6c5', 'd6d7', 'c5c6', 'd7d8q'],
    coachText: {
      1: paragraphs('Same position.', 'Keep access to e3.', 'Play Kd2.'),
      3: paragraphs('Black went to f6, and that is a huge mistake.', 'Black must also keep access to d5, and from f6 it cannot get there in one move.', 'So step onto e3 at once: Black cannot answer on d5, and e4 falls.', 'Play Ke3.'),
      5: paragraphs('e4 has no defender.', 'Take it.', 'Play Kxe4.'),
      7: paragraphs(
        'Your d-pawn is free, and Black’s king is on the wrong side of it.',
        'Push.',
        'Play d5.',
      ),
      9: paragraphs(
        'Black’s king is coming back to stop the pawn.',
        'Support it with your king.',
        'Play Ke5.',
      ),
      11: paragraphs(
        'Black’s king stands in the pawn’s path, but your king supports d6.',
        'Keep pushing.',
        'Play d6.',
      ),
      13: paragraphs(
        'Black’s king attacks the pawn from c6.',
        'From e6 your king protects it and guards d7.',
        'Play Ke6.',
      ),
      15: paragraphs(
        'Push: on d7 the pawn is protected by your king.',
        'Play d7.',
      ),
      17: paragraphs(
        'Black’s king cannot stop it.',
        'Promote.',
        'Play d8=Q.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'e2', to: 'd2', color: 'green' }], squares: pair('e3', 'd5'), note: 'Yellow is the pair. From d2 you keep access to e3.' },
      3: { arrows: [{ from: 'd2', to: 'e3', color: 'green' }], squares: [{ square: 'd5', color: 'yellow' }], note: 'Yellow is d5: Black’s king cannot reach it.' },
      5: { arrows: [{ from: 'e3', to: 'e4', color: 'green' }], note: 'Green takes the pawn.' },
      7: { arrows: [{ from: 'd4', to: 'd5', color: 'green' }, { from: 'd5', to: 'd8', color: 'blue' }], note: 'Blue is your pawn’s road.' },
      9: { arrows: [{ from: 'e4', to: 'e5', color: 'green' }], squares: [{ square: 'd6', color: 'blue' }], note: 'Blue is the square your king covers next.' },
      11: { arrows: [{ from: 'd5', to: 'd6', color: 'green' }], note: 'Green advances the pawn.' },
      13: { arrows: [{ from: 'e5', to: 'e6', color: 'green' }], squares: [{ square: 'd7', color: 'blue' }], note: 'Blue is the square your king covers.' },
      15: { arrows: [{ from: 'd6', to: 'd7', color: 'green' }], squares: [{ square: 'd8', color: 'yellow' }], note: 'Yellow is the promotion square.' },
      17: { arrows: [{ from: 'd7', to: 'd8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    completionText: paragraphs('You win, thanks to Black’s mistake.', '…Kf6 gave up access to d5, so you could step onto e3 at once and Black had no answer.', 'With correct defence (…Kd6) this position is a draw.'),
  },
  {
    id: 'corresponding-squares-8',
    skipGate: true,
    expectedResult: 'draw', // Stockfish 18, 45 s: Kd2/Kf2 0.00 d93
    distinctnessNote: 'Correct play from both sides: Kd2 Kd6! Ke2! Ke6, and the kings repeat. Neither side steps onto its square first; draw by threefold repetition.',
    startFen: LOCKED,
    moves: ['e2d2', 'e6d6', 'd2e2', 'd6e6', 'e2d2', 'e6d6', 'd2e2', 'd6e6'],
    coachText: {
      1: paragraphs('Same position.', 'Keep access to e3.', 'Play Kd2.'),
      3: paragraphs('Black found the correct defence.', 'From d6, Black’s king can still reach d5 if you step onto e3.', 'So do not step onto it: go back to e2 and keep your own access.', 'Play Ke2.'),
      5: paragraphs('Black went back too.', 'Keep access to e3.', 'Play Kd2.'),
      7: paragraphs('Same answer.', 'Play Ke2.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e2', to: 'd2', color: 'green' }], squares: pair('e3', 'd5'), note: 'Yellow is the pair. From d2 you keep access to e3.' },
      3: { arrows: [{ from: 'd2', to: 'e2', color: 'green' }, { from: 'd6', to: 'd5', color: 'red' }], squares: pair('e3', 'd5'), note: 'Yellow is the pair. Red shows Black’s answer if you enter e3.' },
      5: { arrows: [{ from: 'e2', to: 'd2', color: 'green' }] },
      7: { arrows: [{ from: 'd2', to: 'e2', color: 'green' }] },
    },
    completionText: paragraphs('A draw by threefold repetition.', 'Both sides just repeat this position: neither can make progress.', 'Neither side should step onto its corresponding square first.'),
  },
  {
    id: 'corresponding-squares-9',
    keyMoves: [1, 3, 5, 7, 9],
    distinctnessNote: 'Real game, Rösch–Mast 1995: Kf2 is the only draw, then White answers Black’s king two files to the right on the same rank, every move the only draw.',
    startFen: RÖSCH_MAST,
    moves: ['e2f2', 'e4d3', 'f2f3', 'd3d2', 'f3f2', 'd2d1', 'f2f1', 'f5f4', 'f1f2', 'd1d2', 'f2f3', 'd2d3', 'f3f4'],
    coachText: {
      1: paragraphs('A real game: Rösch against Mast, 1995. You are White.', 'Black’s king wants f3, then g2, to win your h-pawn.', 'Here there are many corresponding squares, and they follow a pattern: two files to the right of Black’s king, on the same rank.', 'Keep Black’s king off f3 and e3. This is the only drawing move.', 'Play Kf2.'),
      3: paragraphs('Black’s king went to d3.', 'Its corresponding square is f3. This is the only drawing move.', 'Play Kf3.'),
      5: paragraphs('Black’s king went to d2.', 'Answer on its corresponding square. This is the only drawing move.', 'Play Kf2.'),
      7: paragraphs('Black’s king went to d1.', 'Same pattern. This is the only drawing move.', 'Play Kf1.'),
      9: paragraphs('Black tried a pawn move instead.', 'Step back up. This is the only drawing move.', 'Play Kf2.'),
      11: paragraphs('Black’s king went to d2 again.', 'Play Kf3.'),
      13: paragraphs(
        'Black’s f4 pawn has no defender.',
        'Take it.',
        'Play Kxf4.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'e2', to: 'f2', color: 'green' }, { from: 'e4', to: 'f3', color: 'red' }], note: 'Red is the route Black’s king wants: f3, then g2, then your h-pawn.' },
      3: { arrows: [{ from: 'f2', to: 'f3', color: 'green' }] },
      5: { arrows: [{ from: 'f3', to: 'f2', color: 'green' }] },
      7: { arrows: [{ from: 'f2', to: 'f1', color: 'green' }] },
      9: { arrows: [{ from: 'f1', to: 'f2', color: 'green' }] },
      11: { arrows: [{ from: 'f2', to: 'f3', color: 'green' }] },
      13: { arrows: [{ from: 'f3', to: 'f4', color: 'green' }], note: 'Green takes the pawn.' },
    },
    refutations: {
      1: {
        e2d2: { text: paragraphs('Black’s king goes to f3, then g2, and your h-pawn falls.'), reply: 'e4f3' },
      },
    },
    completionText: paragraphs('A draw.', 'Every time Black’s king moved, you answered on its corresponding square.', 'Keep access to your square, and never be the one forced to leave it.'),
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
