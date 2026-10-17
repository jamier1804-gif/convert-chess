// Outflanking: gain the opposition first; when the enemy king gives way to
// one side, invade on the other side.
//
// Follows a video lesson, line for line, as supplied by the course author.
// Example 1: Ke6! takes the opposition, ...Kd8 Kf7! outflanks. Example 2:
// diagonal opposition (Ke5!), and the b5 pawn takes c6 from Black's king.
// Example 3: the central opposition with Black in zugzwang; with White to
// move, Ke3? loses to ...Ke5 and Kd3! meets the king. Example 4: h5! passes
// the move. Example 5: h3! is a reserve tempo. Final example: White's own c6
// pawn blocks the route; Kd6? and Ke6 only stalemate, c7! clears it. Last:
// the real games Botvinnik–Flohr 1944 and Anand–Mariotti 1988.
//
// Examples 3 to 5 have 8 or 9 pieces, beyond the tablebase, so those scenes
// carry skipGate: their lines come from the course author. Every other scene
// goes through scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Take the opposition; when the enemy king steps aside, go round it on the other side.';
const CENTRAL = '8/8/1p2k3/1Pp3p1/2P1K1P1/8/8/8 w - - 0 1';
const OWN_PAWN = '2k5/8/1pP5/1P1K4/8/8/8/8 w - - 0 1';

export const outflankingScenes = [
  {
    id: 'outflank-round-1',
    distinctnessNote: 'Example 1: Ke6 puts the king in front of the pawn and takes the opposition; after ...Kd8, Kf7 outflanks and the pawn queens.',
    startFen: '4k3/8/8/4PK2/8/8/8/8 w - - 0 1',
    moves: ['f5e6', 'e8d8', 'e6f7', 'd8d7', 'e5e6', 'd7d6', 'e6e7', 'd6d7', 'e7e8q'],
    coachText: {
      1: paragraphs('Welcome to Outflanking the King.', 'Outflanking comes after the opposition: once the enemy king steps aside, your king walks round it, on the other side, to the key squares.', 'So: take the opposition first, and when the king gives way to one side, go round on the other.', 'You are White. First put your king in front of the pawn and take the opposition.', 'Play Ke6.'),
      3: paragraphs('You hold the opposition: one square separates the kings, and it was Black who had to move.', 'Black’s king gave way to d8.', 'So go round the other way.', 'Play Kf7.'),
      5: paragraphs('Your king now controls e6, e7 and e8, the pawn’s key squares.', 'Black’s king cannot get back in front of the pawn, so it simply walks up.', 'Push with check.', 'Play e6+.'),
      7: paragraphs('Your king guards e7 and e8, so the pawn is safe all the way.', 'Play e7.'),
      9: paragraphs(
        'Your king on f7 guards e8.',
        'Promote, with check.',
        'Play e8=Q+.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'f5', to: 'e6', color: 'green' }], squares: [{ square: 'e7', color: 'yellow' }], note: 'Yellow is the square between the kings: you take the opposition.' },
      3: { arrows: [{ from: 'e6', to: 'f7', color: 'green' }], squares: [{ square: 'e7', color: 'blue' }, { square: 'e8', color: 'blue' }], note: 'Blue shows the key squares your king takes over.' },
      5: { arrows: [{ from: 'e5', to: 'e6', color: 'green' }], squares: [{ square: 'e7', color: 'blue' }, { square: 'e8', color: 'blue' }], note: 'Blue shows the squares your king covers.' },
      7: { arrows: [{ from: 'e6', to: 'e7', color: 'green' }], squares: [{ square: 'e8', color: 'blue' }], note: 'Blue is the queening square, covered by your king.' },
      9: { arrows: [{ from: 'e7', to: 'e8', color: 'green' }] },
    },
    completionText: paragraphs('You win.', 'The opposition created the chance, and outflanking used it: when Black’s king stepped aside, yours went round the other side.'),
  },
  {
    id: 'outflank-round-2',
    distinctnessNote: 'Example 2: Ke5 takes the diagonal opposition, Kd5 the direct one. The b5 pawn takes c6 from Black’s king, so White goes round with Ke6, wins b6 and promotes.',
    startFen: '8/2k5/1p6/1P6/5K2/8/8/8 w - - 0 1',
    moves: ['f4e5', 'c7d7', 'e5d5', 'd7c7', 'd5e6', 'c7b7', 'e6d7', 'b7a7', 'd7c7', 'a7a8', 'c7b6', 'a8b8', 'b6a6', 'b8c7', 'b5b6', 'c7b8', 'b6b7', 'b8c7', 'a6a7', 'c7c6', 'b7b8q'],
    coachText: {
      1: paragraphs('A new position. Your target is the b6 pawn.', 'Black’s king is close to it, but yours is much more active.', 'Approach it with the opposition. From e5 you take the diagonal opposition: the kings face each other on a diagonal with one square between them.', 'Play Ke5.'),
      3: paragraphs('Black tries to keep you out.', 'Turn the diagonal opposition into direct opposition.', 'Play Kd5.'),
      5: paragraphs('Black stepped to c7, and now your b5 pawn becomes important.', 'It controls c6, so Black’s king cannot use that square to block you.', 'Go round on the other side.', 'Play Ke6.'),
      7: paragraphs('Keep edging round toward b6, one square at a time.', 'Play Kd7.'),
      9: paragraphs(
        'Black’s king is being pushed toward the corner.',
        'From c7 your king attacks b6 and takes b7 and b8 away from Black’s king.',
        'Play Kc7.',
      ),
      11: paragraphs('The b6 pawn has no defender left.', 'Take it.', 'Play Kxb6.'),
      13: paragraphs('Careful now: with a knight pawn near the corner, there are stalemate tricks.', 'Going to c6 would box Black’s king in too tightly, so go to a6 instead and leave it room.', 'Play Ka6.'),
      15: paragraphs(
        'Black’s king came back to c7.',
        'Push with check: your king on a6 protects the pawn.',
        'Play b6+.',
      ),
      17: paragraphs(
        'Black’s king blocks the pawn from b8.',
        'Push anyway: your king protects b7, and Black’s king still has c7, so there is no stalemate.',
        'Play b7.',
      ),
      19: paragraphs(
        'Black’s king attacks the pawn.',
        'From a7 your king protects the pawn and guards b8.',
        'Play Ka7.',
      ),
      21: paragraphs(
        'Black’s king cannot stop it.',
        'Promote.',
        'Play b8=Q.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'f4', to: 'e5', color: 'green' }], squares: [{ square: 'd6', color: 'yellow' }], note: 'Yellow is the square between the kings on the diagonal.' },
      3: { arrows: [{ from: 'e5', to: 'd5', color: 'green' }], squares: [{ square: 'd6', color: 'yellow' }], note: 'Yellow is the square between the kings: direct opposition.' },
      5: { arrows: [{ from: 'd5', to: 'e6', color: 'green' }], squares: [{ square: 'c6', color: 'blue' }], note: 'Blue is c6, controlled by your b5 pawn.' },
      7: { arrows: [{ from: 'e6', to: 'd7', color: 'green' }] },
      9: { arrows: [{ from: 'd7', to: 'c7', color: 'green' }] },
      11: { arrows: [{ from: 'c7', to: 'b6', color: 'green' }] },
      13: { arrows: [{ from: 'b6', to: 'a6', color: 'green' }], squares: [{ square: 'c6', color: 'red' }], note: 'Red is c6, the square to avoid.' },
      15: { arrows: [{ from: 'b5', to: 'b6', color: 'green' }] },
      17: { arrows: [{ from: 'b6', to: 'b7', color: 'green' }] },
      19: { arrows: [{ from: 'a6', to: 'a7', color: 'green' }], squares: [{ square: 'b8', color: 'blue' }], note: 'Blue is the queening square your king will cover.' },
      21: { arrows: [{ from: 'b7', to: 'b8', color: 'green' }] },
    },
    completionText: paragraphs('You win.', 'Your b5 pawn did more than head for promotion: it took c6 from Black’s king, which opened the way round for yours.'),
  },
  {
    id: 'outflank-round-3',
    skipGate: true,
    expectedResult: 'win', // Stockfish 18, 45 s: Kd5 #+18
    distinctnessNote: 'Example 3, Black to move: White has the opposition and Black is in zugzwang. Black goes to f6, White invades on the other side with Kd5 and wins the queenside pawns.',
    startFen: '8/8/1p3k2/1Pp3p1/2P1K1P1/8/8/8 w - - 1 2',
    moves: ['e4d5', 'f6g6', 'd5c6', 'g6f6', 'c6b6', 'f6e5', 'b6c5', 'e5f4', 'b5b6', 'f4e3', 'b6b7', 'e3d2', 'b7b8q'],
    coachText: {
      1: paragraphs('A new position. Your king was on e4 facing Black’s king on e6, and it was Black’s move.', 'You had the opposition, so Black was in zugzwang: any king move gives you a way in.', 'If Black goes left, you go right toward g5; if Black goes right, you go left toward the queenside pawns.', 'Black went to f6, so go the other way.', 'Play Kd5.'),
      3: paragraphs('Your king is through. Head for the queenside pawns.', 'Play Kc6.'),
      5: paragraphs(
        'Black’s king is coming back, but too late to save the queenside.',
        'Take the b6 pawn.',
        'Play Kxb6.',
      ),
      7: paragraphs(
        'Black’s king is heading for your kingside pawns.',
        'Ignore it, and take c5 as well.',
        'Play Kxc5.',
      ),
      9: paragraphs(
        'Black’s king attacks g4, but your b-pawn is free and far faster.',
        'Play b6.',
      ),
      11: paragraphs(
        'Black’s king is nowhere near the b-pawn.',
        'Keep pushing.',
        'Play b7.',
      ),
      13: paragraphs(
        'Promote.',
        'Play b8=Q.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'e4', to: 'd5', color: 'green' }, { from: 'd5', to: 'c6', color: 'blue' }], note: 'Blue shows your road to the queenside pawns.' },
      3: { arrows: [{ from: 'd5', to: 'c6', color: 'green' }] },
      5: { arrows: [{ from: 'c6', to: 'b6', color: 'green' }] },
      7: { arrows: [{ from: 'b6', to: 'c5', color: 'green' }] },
      9: { arrows: [{ from: 'b5', to: 'b6', color: 'green' }], squares: [{ square: 'b8', color: 'yellow' }], note: 'Yellow is the promotion square.' },
      11: { arrows: [{ from: 'b6', to: 'b7', color: 'green' }] },
      13: { arrows: [{ from: 'b7', to: 'b8', color: 'green' }] },
    },
    completionText: paragraphs('You win.', 'With the opposition, Black was in zugzwang: when its king went one way, yours went the other.'),
  },
  {
    id: 'outflank-round-4',
    skipGate: true,
    // Learner-POV result of the final position: Black queens. No sceneRole:
    // lessonGate.test.ts requires verified==='tablebase' for any line with a
    // sceneRole, and this 10-piece start cannot be tablebase-verified.
    expectedResult: 'loss',
    distinctnessNote: 'Example 3, White to move: Ke3 walks into ...Ke5, and White has to give up the opposition. Black outflanks with ...Kf4, wins the pawns and queens.',
    startFen: CENTRAL,
    moves: ['e4e3', 'e6e5', 'e3d3', 'e5f4', 'd3c3', 'f4g4', 'c3d3', 'g4f4', 'd3c3', 'f4e3', 'c3b3', 'e3d3', 'b3a4', 'd3c4', 'a4a3', 'c4b5', 'a3b3', 'b5c6', 'b3c3', 'g5g4', 'c3d3', 'g4g3', 'd3e3', 'g3g2', 'e3d2', 'g2g1q'],
    betterMoves: {
      1: {
        e4d3: paragraphs('Kd3 is a good move: it keeps the draw.', 'If Black answers on e5, you step sideways to e3 and meet the king. The next example shows it.', 'First, test Ke3 and see what goes wrong. Play Ke3.'),
        e4f3: paragraphs('Kf3 is a good move: it keeps the draw.', 'If Black answers on e5, you step sideways to e3 and meet the king. The next example shows the same idea with Kd3.', 'First, test Ke3 and see what goes wrong. Play Ke3.'),
      },
    },
    coachText: {
      1: paragraphs('Same position, but now it is your move, so Black has the opposition.', 'You have three natural king moves: d3, e3 and f3.', 'Before you move, predict Black’s answer: it will go to e5.', 'So the question is which square lets you meet it there. Test the natural one first.', 'Play Ke3.'),
      3: paragraphs('Black answered on e5, and the kings face each other with you to move again.', 'You have to give up the opposition and step aside.', 'Play Kd3.'),
      5: paragraphs('Black outflanked you on the other side and is heading for your g-pawn.', 'Play Kc3.'),
      7: paragraphs(
        'Black took g4.',
        'Try to bring your king back to help.',
        'Play Kd3.',
      ),
      9: paragraphs(
        'Black’s king now heads for your queenside pawns.',
        'Play Kc3.',
      ),
      11: paragraphs(
        'Your king cannot hold everything.',
        'Play Kb3.',
      ),
      13: paragraphs(
        'Black’s king attacks c4, and you cannot hold it.',
        'Play Ka4.',
      ),
      15: paragraphs('Black took c4.', 'Play Ka3.'),
      17: paragraphs('Black took b5 too.', 'Play Kb3.'),
      19: paragraphs('Black’s g-pawn is running, and your king is too far away.', 'Play Kc3.'),
      21: paragraphs(
        'The g-pawn keeps running.',
        'Play Kd3.',
      ),
      23: paragraphs(
        'The pawn is two steps from queening.',
        'Play Ke3.',
      ),
      25: paragraphs(
        'It is too late: even without the g-pawn, Black’s queenside pawns would win.',
        'Play Kd2.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'e4', to: 'e3', color: 'green' }, { from: 'e6', to: 'e5', color: 'red' }], note: 'Red shows Black’s answer.' },
      3: { arrows: [{ from: 'e3', to: 'd3', color: 'green' }, { from: 'e5', to: 'f4', color: 'red' }], note: 'Red shows Black going round on the other side.' },
      5: { arrows: [{ from: 'd3', to: 'c3', color: 'green' }] },
      7: { arrows: [{ from: 'c3', to: 'd3', color: 'green' }] },
      9: { arrows: [{ from: 'd3', to: 'c3', color: 'green' }] },
      11: { arrows: [{ from: 'c3', to: 'b3', color: 'green' }] },
      13: { arrows: [{ from: 'b3', to: 'a4', color: 'green' }] },
      15: { arrows: [{ from: 'a4', to: 'a3', color: 'green' }] },
      17: { arrows: [{ from: 'a3', to: 'b3', color: 'green' }] },
      19: { arrows: [{ from: 'b3', to: 'c3', color: 'green' }, { from: 'g4', to: 'g1', color: 'red' }], note: 'Red is the road of Black’s g-pawn.' },
      21: { arrows: [{ from: 'c3', to: 'd3', color: 'green' }] },
      23: { arrows: [{ from: 'd3', to: 'e3', color: 'green' }] },
      25: { arrows: [{ from: 'e3', to: 'd2', color: 'green' }], squares: [{ square: 'g1', color: 'red' }], note: 'Red is the promotion square.' },
    },
    completionText: paragraphs('Black queens and wins.', 'After you went to e3, Black answered on e5, and you had to give up the opposition.', 'Black then went round you, exactly as you did to Black in the last scene.'),
  },
  {
    id: 'outflank-round-5',
    skipGate: true,
    expectedResult: 'draw', // Stockfish 18, 45 s: Kf3/Kd3 0.00, Ke3 #-21
    distinctnessNote: 'Example 3, the correct idea: anticipate ...Ke5. Kd3 lets White meet it with Ke3, restoring the opposition, and the position repeats.',
    startFen: CENTRAL,
    moves: ['e4d3', 'e6e5', 'd3e3', 'e5d6', 'e3e4', 'd6e6', 'e4d3'],
    coachText: {
      1: paragraphs('Same position.', 'Ask where your king needs to be after Black answers on e5.', 'From d3 or f3, you can step sideways to e3 and meet the king.', 'Keep your king facing your opponent’s king.', 'Play Kd3.'),
      3: paragraphs('Black went to e5.', 'Meet it: the kings face each other again, and now Black has to move.', 'Play Ke3.'),
      5: paragraphs('Black stepped back.', 'Take the opposition again.', 'Play Ke4.'),
      7: paragraphs('Same position, same answer.', 'Play Kd3.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e4', to: 'd3', color: 'green' }], squares: [{ square: 'e3', color: 'blue' }], note: 'Blue is e3, where you meet Black’s king.' },
      3: { arrows: [{ from: 'd3', to: 'e3', color: 'green' }] },
      5: { arrows: [{ from: 'e3', to: 'e4', color: 'green' }] },
      7: { arrows: [{ from: 'e4', to: 'd3', color: 'green' }], squares: [{ square: 'e3', color: 'blue' }], note: 'Blue is e3, where you meet Black’s king.' },
    },
    refutations: {
      1: {
        e4e3: { text: paragraphs('You tested this already.', 'Black answers on e5, and you have to give up the opposition.'), reply: 'e6e5' },
      },
    },
    completionText: paragraphs('The position repeats: a draw.', 'When you do not have the opposition, do not move automatically.', 'Ask where your king needs to be after the opponent’s next move.'),
  },
  {
    id: 'outflank-round-6',
    skipGate: true,
    expectedResult: 'win', // Stockfish 18, 45 s: h5 #+22
    distinctnessNote: 'Example 4: the h4 pawn is attacked. h5 passes the move, so Black is in zugzwang; after ...Kf6, Kd5 invades and White promotes.',
    startFen: '8/8/1p2k2p/1Pp3p1/2P1K1PP/8/8/8 w - - 0 1',
    moves: ['h4h5', 'e6f6', 'e4d5', 'f6e7', 'd5c6', 'e7f6', 'c6b6', 'f6e5', 'b6c5', 'e5f4', 'b5b6', 'f4e3', 'b6b7', 'e3d2', 'b7b8q'],
    coachText: {
      1: paragraphs('Now White has an extra pawn on h4, and it is attacked.', 'Taking on g5 just returns to the last position with you to move, so Black would have the opposition.', 'Instead, pass the move with your pawn: the centre stays exactly the same, but now Black has to move.', 'Play h5.'),
      3: paragraphs('Black is in zugzwang and gave way to f6.', 'Invade on the other side.', 'Play Kd5.'),
      5: paragraphs(
        'Black’s king is trying to come back to the queenside.',
        'Head for the pawns there.',
        'Play Kc6.',
      ),
      7: paragraphs(
        'Black’s king went back to f6, far from b6.',
        'Take the b6 pawn.',
        'Play Kxb6.',
      ),
      9: paragraphs(
        'Black’s king is heading for your kingside pawns.',
        'Take c5 as well.',
        'Play Kxc5.',
      ),
      11: paragraphs(
        'Black’s king attacks g4, but your b-pawn is far faster.',
        'Play b6.',
      ),
      13: paragraphs(
        'Black’s king cannot get back in time.',
        'Keep pushing.',
        'Play b7.',
      ),
      15: paragraphs(
        'Promote.',
        'Play b8=Q.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'h4', to: 'h5', color: 'green' }], note: 'The pawn move passes the turn to Black.' },
      3: { arrows: [{ from: 'e4', to: 'd5', color: 'green' }, { from: 'd5', to: 'c6', color: 'blue' }], note: 'Blue shows your road to the queenside pawns.' },
      5: { arrows: [{ from: 'd5', to: 'c6', color: 'green' }] },
      7: { arrows: [{ from: 'c6', to: 'b6', color: 'green' }] },
      9: { arrows: [{ from: 'b6', to: 'c5', color: 'green' }] },
      11: { arrows: [{ from: 'b5', to: 'b6', color: 'green' }], squares: [{ square: 'b8', color: 'yellow' }], note: 'Yellow is the promotion square.' },
      13: { arrows: [{ from: 'b6', to: 'b7', color: 'green' }] },
      15: { arrows: [{ from: 'b7', to: 'b8', color: 'green' }] },
    },
    refutations: {
      1: {
        h4g5: { text: paragraphs('After the exchange it is the last position again, with you to move.', 'Black keeps the opposition. Pass the move instead.'), reply: 'h6g5' },
      },
    },
    completionText: paragraphs('You win.', 'A pawn move can be a waiting move: it changes whose turn it is, and so who has the opposition.'),
  },
  {
    id: 'outflank-round-7',
    skipGate: true,
    expectedResult: 'win', // Stockfish 18, 45 s: h3 #+21
    distinctnessNote: 'Example 5: the h-pawn starts on h2, a reserve tempo. h3 passes the move, Black gives way with ...Kf6, and Kd5 wins the queenside pawns.',
    startFen: '8/8/1p2k2p/1Pp3p1/2P1K1P1/8/7P/8 w - - 0 1',
    moves: ['h2h3', 'e6f6', 'e4d5', 'f6g6', 'd5c6', 'g6f6', 'c6b6', 'f6e5', 'b6c5', 'e5f4', 'b5b6', 'f4e3', 'b6b7', 'e3d2', 'b7b8q'],
    coachText: {
      1: paragraphs('Now your h-pawn starts on h2.', 'Your spare pawn move is a reserve tempo: you can use it whenever you need to hand the turn to Black.', 'Use it now, and Black has to move.', 'Play h3.'),
      3: paragraphs('Black is in zugzwang and gave way to f6.', 'Invade on the other side.', 'Play Kd5.'),
      5: paragraphs(
        'Black’s king is trying to come back.',
        'Head for the queenside pawns.',
        'Play Kc6.',
      ),
      7: paragraphs(
        'Black’s king went back to f6, far from b6.',
        'Take the b6 pawn.',
        'Play Kxb6.',
      ),
      9: paragraphs(
        'Black’s king is heading for your kingside pawns.',
        'Take c5 as well.',
        'Play Kxc5.',
      ),
      11: paragraphs(
        'Black’s king attacks g4, but your b-pawn is far faster.',
        'Play b6.',
      ),
      13: paragraphs(
        'Black’s king cannot get back in time.',
        'Keep pushing.',
        'Play b7.',
      ),
      15: paragraphs(
        'Promote.',
        'Play b8=Q.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'h2', to: 'h3', color: 'green' }], note: 'The pawn move passes the turn to Black.' },
      3: { arrows: [{ from: 'e4', to: 'd5', color: 'green' }, { from: 'd5', to: 'c6', color: 'blue' }], note: 'Blue shows your road to the queenside pawns.' },
      5: { arrows: [{ from: 'd5', to: 'c6', color: 'green' }] },
      7: { arrows: [{ from: 'c6', to: 'b6', color: 'green' }] },
      9: { arrows: [{ from: 'b6', to: 'c5', color: 'green' }] },
      11: { arrows: [{ from: 'b5', to: 'b6', color: 'green' }], squares: [{ square: 'b8', color: 'yellow' }], note: 'Yellow is the promotion square.' },
      13: { arrows: [{ from: 'b6', to: 'b7', color: 'green' }] },
      15: { arrows: [{ from: 'b7', to: 'b8', color: 'green' }] },
    },
    completionText: paragraphs('You win.', 'A spare pawn move lets you hand over the turn at the critical moment without changing anything else.'),
  },
  {
    id: 'outflank-round-8',
    sceneRole: 'experiment',
    distinctnessNote: 'Final example: walking in with Kd6 and c7+ still wins; only supporting the pawn with Kc6 stalemates.',
    startFen: OWN_PAWN,
    moves: ['d5d6', 'c8d8', 'c6c7', 'd8c8', 'd6c6'],
    betterMoves: {
      5: {
        d6d5: paragraphs('Kd5 is a good move: it keeps the win.', 'Supporting the pawn with Kc6 looks natural, so first test it and see what goes wrong. Play Kc6.'),
        d6e5: paragraphs('Ke5 is a good move: it keeps the win.', 'Supporting the pawn with Kc6 looks natural, so first test it and see what goes wrong. Play Kc6.'),
        d6e6: paragraphs('Ke6 is a good move: it keeps the win.', 'Supporting the pawn with Kc6 looks natural, so first test it and see what goes wrong. Play Kc6.'),
        d6e7: paragraphs('Ke7 is a good move: it keeps the win.', 'Supporting the pawn with Kc6 looks natural, so first test it and see what goes wrong. Play Kc6.'),
      },
    },
    coachText: {
      1: paragraphs('A new position. Your extra pawn on c6 is passed and protected, your king is active, and Black’s king is trapped on the back rank.', 'It looks completely winning.', 'Walk straight in and see where the trap is.', 'Play Kd6.'),
      3: paragraphs('Push with check, to drive Black’s king away from c8.', 'Play c7+.'),
      5: paragraphs(
        'Black’s king stepped back in front of the pawn.',
        'Supporting the pawn with Kc6 looks natural, so test it.',
        'Play Kc6.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'd5', to: 'd6', color: 'green' }] },
      3: { arrows: [{ from: 'c6', to: 'c7', color: 'green' }] },
      5: { arrows: [{ from: 'd6', to: 'c6', color: 'green' }] },
    },
    completionText: paragraphs('Stalemate: a draw.', 'Kd6 and c7+ were fine: after ...Kc8 you could still win with Ke7, Ke6, Ke5 or Kd5.', 'Only Kc6 threw the win away, because it took Black’s king’s last square while the b6 pawn is blocked.'),
  },
  {
    id: 'outflank-round-9',
    sceneRole: 'experiment',
    distinctnessNote: 'Final example: entering from the side is slow but still winning; again only the final Kc6 stalemates.',
    startFen: OWN_PAWN,
    moves: ['d5e6', 'c8c7', 'e6e7', 'c7c8', 'e7d6', 'c8d8', 'c6c7', 'd8c8', 'd6c6'],
    betterMoves: {
      9: {
        d6d5: paragraphs('Kd5 is a good move: it keeps the win.', 'Supporting the pawn with Kc6 looks natural, so first test it and see what goes wrong. Play Kc6.'),
        d6e5: paragraphs('Ke5 is a good move: it keeps the win.', 'Supporting the pawn with Kc6 looks natural, so first test it and see what goes wrong. Play Kc6.'),
        d6e6: paragraphs('Ke6 is a good move: it keeps the win.', 'Supporting the pawn with Kc6 looks natural, so first test it and see what goes wrong. Play Kc6.'),
        d6e7: paragraphs('Ke7 is a good move: it keeps the win.', 'Supporting the pawn with Kc6 looks natural, so first test it and see what goes wrong. Play Kc6.'),
      },
    },
    coachText: {
      1: paragraphs('Same position.', 'Now try to enter from the side instead.', 'Play Ke6.'),
      3: paragraphs(
        'Black stepped to c7.',
        'Keep trying to get round.',
        'Play Ke7.',
      ),
      5: paragraphs('Black went back to c8.', 'Going round this way is slow, but it still wins.', 'Play Kd6.'),
      7: paragraphs('Push with check.', 'Play c7+.'),
      9: paragraphs(
        'Black’s king stepped back in front of the pawn.',
        'Supporting the pawn with Kc6 looks natural, so test it.',
        'Play Kc6.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'd5', to: 'e6', color: 'green' }] },
      3: { arrows: [{ from: 'e6', to: 'e7', color: 'green' }] },
      5: { arrows: [{ from: 'e7', to: 'd6', color: 'green' }] },
      7: { arrows: [{ from: 'c6', to: 'c7', color: 'green' }] },
      9: { arrows: [{ from: 'd6', to: 'c6', color: 'green' }] },
    },
    completionText: paragraphs('The same stalemate.', 'Every move before Kc6 still won.', 'Kc6 is the one move that stalemates: it takes Black’s king’s last square while the b6 pawn is blocked.'),
  },
  {
    id: 'outflank-round-10',
    practiceEligible: true,
    distinctnessNote: 'The solution: c7 gets rid of the pawn that blocks the king. After ...Kxc7 it is Example 2 again: Ke6, round to b6, Ka6 rather than Kc6, and promote.',
    startFen: OWN_PAWN,
    moves: ['c6c7', 'c8c7', 'd5e6', 'c7b7', 'e6d7', 'b7b8', 'd7c6', 'b8a7', 'c6c7', 'a7a8', 'c7b6', 'a8b8', 'b6a6', 'b8c7', 'b5b6', 'c7b8', 'b6b7', 'b8c7', 'a6a7', 'c7c6', 'b7b8q'],
    coachText: {
      1: paragraphs('Same position.', 'Your c6 pawn is not an asset here: it blocks your own king.', 'Get rid of it. If Black does not take it, it simply promotes.', 'Play c7.'),
      3: paragraphs('Black took the pawn, and c6 is free for your king.', 'This is the b-pawn ending from earlier in the course.', 'Go round the king.', 'Play Ke6.'),
      5: paragraphs(
        'Black’s king guards b6 from b7.',
        'Keep going round, toward c6.',
        'Play Kd7.',
      ),
      7: paragraphs('Now c6 is yours, and the b6 pawn is attacked.', 'Play Kc6.'),
      9: paragraphs(
        'Black’s king still defends b6 from a7.',
        'Push it into the corner: from c7 your king takes b7 and b8.',
        'Play Kc7.',
      ),
      11: paragraphs(
        'Black’s king is in the corner, and b6 has no defender left.',
        'Take it.',
        'Play Kxb6.',
      ),
      13: paragraphs('Near the corner with a knight pawn, stalemate is a danger: use a6, not c6.', 'Play Ka6.'),
      15: paragraphs(
        'Black’s king came back to c7.',
        'Push with check: your king on a6 protects the pawn.',
        'Play b6+.',
      ),
      17: paragraphs(
        'Black’s king blocks the pawn from b8.',
        'Push anyway: your king protects b7, and Black’s king still has c7, so there is no stalemate.',
        'Play b7.',
      ),
      19: paragraphs(
        'Black’s king attacks the pawn.',
        'From a7 your king protects the pawn and guards b8.',
        'Play Ka7.',
      ),
      21: paragraphs(
        'Black’s king cannot stop it.',
        'Promote.',
        'Play b8=Q.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'c6', to: 'c7', color: 'green' }], note: 'Green clears c6 for your king.' },
      3: { arrows: [{ from: 'd5', to: 'e6', color: 'green' }, { from: 'e6', to: 'c6', color: 'blue' }], note: 'Blue shows the route round to b6.' },
      5: { arrows: [{ from: 'e6', to: 'd7', color: 'green' }] },
      7: { arrows: [{ from: 'd7', to: 'c6', color: 'green' }] },
      9: { arrows: [{ from: 'c6', to: 'c7', color: 'green' }] },
      11: { arrows: [{ from: 'c7', to: 'b6', color: 'green' }] },
      13: { arrows: [{ from: 'b6', to: 'a6', color: 'green' }], squares: [{ square: 'c6', color: 'red' }], note: 'Red is c6, the square to avoid.' },
      15: { arrows: [{ from: 'b5', to: 'b6', color: 'green' }] },
      17: { arrows: [{ from: 'b6', to: 'b7', color: 'green' }] },
      19: { arrows: [{ from: 'a6', to: 'a7', color: 'green' }], squares: [{ square: 'b8', color: 'blue' }], note: 'Blue is the queening square your king will cover.' },
      21: { arrows: [{ from: 'b7', to: 'b8', color: 'green' }] },
    },
    completionText: paragraphs('You win.', 'A passed pawn is not always worth keeping as it is.', 'Your c6 pawn was blocking your king; once it was gone, outflanking won the real target, b6.'),
  },
  {
    id: 'outflank-4',
    practiceEligible: true,
    keyMoves: [3],
    distinctnessNote: 'Real game: Botvinnik–Flohr, USSR Championship 1944. Facing the king with Kf5 or Ke5 draws; heading round to b6 wins.',
    startFen: '8/8/1p6/4K2k/1p6/1P6/8/8 w - - 0 58',
    moves: ['e5d5', 'h5g5', 'd5c6', 'g5f5', 'c6b6', 'f5e6', 'b6c5', 'e6d7', 'c5b4', 'd7c6', 'b4a5', 'c6b7', 'a5b5', 'b7c7', 'b5a6', 'c7b8', 'a6b6', 'b8c8', 'b3b4', 'c8b8', 'b4b5', 'b8c8', 'b6a7', 'c8d7', 'b5b6', 'd7c6', 'b6b7', 'c6c7', 'b7b8q'],
    coachText: {
      1: paragraphs('A real game: Botvinnik against Flohr, USSR Championship 1944. You are White.', 'Black’s king is on h5, and your target is the b6 pawn.', 'Taking the opposition from f5 only draws. You do not need to face the king at all.', 'Head for b6.', 'Play Kd5.'),
      3: paragraphs('Black’s king is racing back.', 'Stepping back to e5 to face it would draw. Keep going round to the target.', 'This is the only winning move.', 'Play Kc6.'),
      5: paragraphs('Take the pawn.', 'Play Kxb6.'),
      7: paragraphs(
        'Black’s king is coming back, but it is too late for the queenside.',
        'Go for the b4 pawn too.',
        'Play Kc5.',
      ),
      9: paragraphs(
        'Nothing protects b4.',
        'Take it.',
        'Play Kxb4.',
      ),
      11: paragraphs('Now win the pawn ending. Get your king in front of your pawn.', 'Play Ka5.'),
      13: paragraphs(
        'Black’s king is guarding the queening corner.',
        'Keep moving up the board, ahead of your pawn.',
        'Play Kb5.',
      ),
      15: paragraphs(
        'Keep moving up: the king leads the way.',
        'Play Ka6.',
      ),
      17: paragraphs(
        'Step to b6: on the sixth rank, ahead of its pawn, your king has a winning set-up.',
        'Play Kb6.',
      ),
      19: paragraphs('Now push the pawn up behind your king.', 'Play b4.'),
      21: paragraphs(
        'Black’s king can only shuffle.',
        'Push again.',
        'Play b5.',
      ),
      23: paragraphs('Step aside so the pawn can advance.', 'Play Ka7.'),
      25: paragraphs(
        'Your king on a7 protects b6 and guards b8, so push.',
        'Play b6.',
      ),
      27: paragraphs(
        'Your king protects b7.',
        'Push again.',
        'Play b7.',
      ),
      29: paragraphs(
        'Your king guards b8.',
        'Promote, with check.',
        'Play b8=Q+.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'e5', to: 'd5', color: 'green' }, { from: 'd5', to: 'c6', color: 'blue' }], note: 'Blue shows the route round to the b6 pawn.' },
      3: { arrows: [{ from: 'd5', to: 'c6', color: 'green' }] },
      5: { arrows: [{ from: 'c6', to: 'b6', color: 'green' }], note: '' },
      7: { arrows: [{ from: 'b6', to: 'c5', color: 'green' }] },
      9: { arrows: [{ from: 'c5', to: 'b4', color: 'green' }], note: '' },
      11: { arrows: [{ from: 'b4', to: 'a5', color: 'green' }], note: '' },
      13: { arrows: [{ from: 'a5', to: 'b5', color: 'green' }], note: 'Green moves your king up.' },
      15: { arrows: [{ from: 'b5', to: 'a6', color: 'green' }], note: 'Green moves your king up.' },
      17: { arrows: [{ from: 'a6', to: 'b6', color: 'green' }], note: 'Green puts your king in front of the pawn.' },
      19: { arrows: [{ from: 'b3', to: 'b4', color: 'green' }], note: '' },
      21: { arrows: [{ from: 'b4', to: 'b5', color: 'green' }], note: 'Green advances the pawn.' },
      23: { arrows: [{ from: 'b6', to: 'a7', color: 'green' }], squares: [{ square: 'b8', color: 'blue' }], note: 'Blue is the promotion square your king covers.' },
      25: { arrows: [{ from: 'b5', to: 'b6', color: 'green' }], note: 'Green advances the pawn.' },
      27: { arrows: [{ from: 'b6', to: 'b7', color: 'green' }], note: 'Green advances the pawn.' },
      29: { arrows: [{ from: 'b7', to: 'b8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        e5f5: { text: paragraphs('That takes the opposition, but it only draws.', 'The target is on b6, not on the kingside.'), reply: 'h5h4' },
      },
      3: {
        d5e5: { text: paragraphs('Facing the king again only draws.', 'Keep going round to b6.'), reply: 'g5g4' },
      },
    },
    completionText: paragraphs('Botvinnik played exactly this and won.', 'He never tried to face Flohr’s king. He went round to the pawns and took them.', 'The opposition helps only when it gets you to the square you want.'),
  },
  {
    id: 'outflank-5',
    practiceEligible: true,
    keyMoves: [1],
    distinctnessNote: 'Real game: Anand–Mariotti, Thessaloniki Olympiad 1988. Kg4 takes the opposition and draws; Ke3 goes round to the d5 pawn and wins.',
    startFen: '8/6p1/6k1/3pP3/5P2/5K2/8/8 w - - 0 57',
    moves: ['f3e3', 'g6f5', 'e3d4', 'f5f4', 'd4d5', 'f4f5', 'e5e6', 'f5f6', 'd5d6', 'g7g5', 'e6e7', 'g5g4', 'e7e8q'],
    coachText: {
      1: paragraphs('Your target is the d5 pawn.', 'Taking the opposition from g4 only draws.', 'Go round the other way, toward d4. This is the only winning move.', 'Play Ke3.'),
      3: paragraphs('Black attacks f4. Let it go: the d5 pawn matters more.', 'Play Kd4.'),
      5: paragraphs('Black took f4. Take d5, and your e-pawn is free.', 'Play Kxd5.'),
      7: paragraphs('Run with the pawn. Your king supports it.', 'Play e6.'),
      9: paragraphs('Your king guards e7.', 'Play Kd6.'),
      11: paragraphs(
        'Black’s last pawn is far away.',
        'Push.',
        'Play e7.',
      ),
      13: paragraphs(
        'Nothing can stop it.',
        'Promote.',
        'Play e8=Q.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'f3', to: 'e3', color: 'green' }, { from: 'e3', to: 'd4', color: 'blue' }], note: 'Blue shows the route round to the d5 pawn.' },
      3: { arrows: [{ from: 'e3', to: 'd4', color: 'green' }] },
      5: { arrows: [{ from: 'd4', to: 'd5', color: 'green' }], note: '' },
      7: { arrows: [{ from: 'e5', to: 'e6', color: 'green' }], note: '' },
      9: { arrows: [{ from: 'd5', to: 'd6', color: 'green' }], squares: [{ square: 'e7', color: 'blue' }], note: 'Blue is e7, the pawn’s next square.' },
      11: { arrows: [{ from: 'e6', to: 'e7', color: 'green' }], note: 'Green advances the pawn.' },
      13: { arrows: [{ from: 'e7', to: 'e8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        f3g4: { text: paragraphs('That takes the opposition, but it only draws.', 'Your target is d5, on the other side.'), reply: 'g6f7' },
      },
    },
    completionText: paragraphs('Mariotti resigned after Ke3.', 'Anand turned away from Black’s king and went round to the pawn that mattered.', 'Find the target first. Then take the route the defender cannot cover.'),
  },
].map((scene, index, all) => ({
  name: 'Outflanking the King',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'outflank-round-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
