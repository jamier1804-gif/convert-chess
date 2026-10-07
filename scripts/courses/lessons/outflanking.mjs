// Outflanking: once the defending king steps aside, stop matching it
// head-on. Ask which square you really want, and go round through the side
// it just left.
//
// Anchor: blocked b-pawns (textbook structure). White: Kd4, b4; Black: Ke6,
// b5; White to move. Black's king has just left d6, so c5 is open. Ke4
// (taking the opposition) draws; Kc5 is the only win. Changed variable: the
// pawns on the c-file, where Kd5 is the only win and Kf4 draws. Real games:
// Botvinnik–Flohr, USSR Championship 1944 (Kf5 draws, Kd5 and Kc6 win) and
// Anand–Mariotti, Thessaloniki Olympiad 1988 (Kg4 draws, Ke3 wins). Every
// claim is checked by scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'When the defending king steps aside, do not keep facing it: go round through the side it left, toward the square you really want.';
const ANCHOR = '8/8/4k3/1p6/1P1K4/8/8/8 w - - 0 1';

export const outflankingScenes = [
  {
    id: 'outflank-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: Ke4 takes the opposition, but Black’s king returns to guard the queenside and the position is a draw.',
    startFen: ANCHOR,
    moves: ['d4e4', 'e6d6', 'e4d4', 'd6c6'],
    coachText: {
      1: paragraphs('Welcome to Outflanking.', 'Here you learn what to do after the defending king steps aside: go round it.', 'Your target is the b5 pawn, and the doorway to it is c5.', 'Black’s king has just stepped from d6 to e6.', 'A natural idea is to face it again and take the opposition. Test it.', 'Play Ke4.'),
      3: paragraphs('Black’s king came back to d6 and guards c5 again.', 'Return to d4.', 'Play Kd4.'),
    },
    visuals: {
      1: { arrows: [{ from: 'd4', to: 'e4', color: 'green' }], squares: [{ square: 'b5', color: 'red' }, { square: 'c5', color: 'yellow' }], note: 'Red is the target. Yellow is the doorway to it.' },
      3: { arrows: [{ from: 'e4', to: 'd4', color: 'green' }], squares: [{ square: 'c5', color: 'red' }], note: 'Red is c5, guarded again by Black’s king.' },
    },
    completionText: paragraphs('A draw.', 'Black’s king reached c6 and guards b5 for good.', 'You had the opposition, but the opposition was never the goal. The goal was c5, and you gave Black time to cover it.'),
  },
  {
    id: 'outflank-2',
    keyMoves: [1],
    distinctnessNote: 'The fix: Kc5, through the side Black just left. The b5 pawn falls and the b-pawn promotes.',
    startFen: ANCHOR,
    moves: ['d4c5', 'e6d7', 'c5b5', 'd7c7', 'b5a6', 'c7b8', 'b4b5', 'b8a8', 'b5b6', 'a8b8', 'b6b7', 'b8c7', 'a6a7', 'c7d7', 'b7b8q'],
    coachText: {
      1: paragraphs('Same position.', 'Black’s king left d6, so c5 is free right now.', 'Go straight through the doorway, round the side Black just left.', 'This is the only winning move.', 'Play Kc5.'),
      3: paragraphs('Black’s king is too late to protect b5.', 'Play Kxb5.'),
      5: paragraphs('Now win the pawn ending. Keep your king in front of your pawn.', 'Play Ka6.'),
      7: paragraphs('Your king guards b7, so the pawn can advance.', 'Play b5.'),
      9: paragraphs('Keep pushing.', 'Play b6.'),
      11: paragraphs('Push again.', 'Play b7.'),
      13: paragraphs('Step aside to clear b8 for the pawn.', 'Play Ka7.'),
      15: paragraphs('Promote.', 'Play b8=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'd4', to: 'c5', color: 'green' }, { from: 'c5', to: 'b5', color: 'blue' }], squares: [{ square: 'd6', color: 'yellow' }], note: 'Yellow is d6, the square Black’s king just left. Blue shows where you are heading.' },
      3: { arrows: [{ from: 'c5', to: 'b5', color: 'green' }], squares: [{ square: 'b5', color: 'red' }], note: 'Red is the pawn you are taking.' },
      5: { arrows: [{ from: 'b5', to: 'a6', color: 'green' }], squares: [{ square: 'b7', color: 'blue' }], note: 'Blue is b7, a square your king will control.' },
      7: { arrows: [{ from: 'b4', to: 'b5', color: 'green' }], squares: [{ square: 'a6', color: 'blue' }], note: 'Blue is your king, in front of the pawn.' },
      9: { arrows: [{ from: 'b5', to: 'b6', color: 'green' }], note: 'Green advances the pawn.' },
      11: { arrows: [{ from: 'b6', to: 'b7', color: 'green' }], note: 'Green advances the pawn.' },
      13: { arrows: [{ from: 'a6', to: 'a7', color: 'green' }], squares: [{ square: 'b8', color: 'blue' }], note: 'Blue is the promotion square your king covers.' },
      15: { arrows: [{ from: 'b7', to: 'b8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        d4e4: { text: paragraphs('That is the opposition move you tested.', 'Black’s king goes back to d6 and covers c5.'), reply: 'e6d6' },
      },
    },
    completionText: paragraphs('You win.', 'When Black’s king stepped aside, you went round through the side it left instead of facing it again.', 'After a concession, ask: which square do I really want, and is the way to it open now?'),
  },
  {
    id: 'outflank-3',
    practiceEligible: true,
    keyMoves: [1],
    distinctnessNote: 'One variable changed: the pawns stand on the c-file, so the target is c5 and the doorway is d5.',
    startFen: '8/8/5k2/2p5/2P1K3/8/8/8 w - - 0 1',
    moves: ['e4d5', 'f6e7', 'd5c5', 'e7d7', 'c5b6', 'd7c8', 'c4c5', 'c8b8', 'c5c6', 'b8c8', 'c6c7', 'c8d7', 'b6b7', 'd7e7', 'c7c8q'],
    coachText: {
      1: paragraphs('One thing changed: the pawns are on the c-file, and the kings are one file further right.', 'Your target is c5. Black’s king has just stepped from e6 to f6.', 'Taking the opposition from f4 only draws.', 'Go round through the square Black gave up. This is the only winning move.', 'Play Kd5.'),
      3: paragraphs('Black cannot get back in time.', 'Play Kxc5.'),
      5: paragraphs('Get your king in front of your pawn.', 'Play Kb6.'),
      7: paragraphs('Your king guards c7, so push.', 'Play c5.'),
      9: paragraphs('Keep pushing.', 'Play c6.'),
      11: paragraphs('Push again.', 'Play c7.'),
      13: paragraphs('Cover the promotion square.', 'Play Kb7.'),
      15: paragraphs('Promote.', 'Play c8=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e4', to: 'd5', color: 'green' }, { from: 'd5', to: 'c5', color: 'blue' }], squares: [{ square: 'e6', color: 'yellow' }], note: 'Yellow is e6, the square Black’s king just left. Blue shows where you are heading.' },
      3: { arrows: [{ from: 'd5', to: 'c5', color: 'green' }], squares: [{ square: 'c5', color: 'red' }], note: 'Red is the pawn you are taking.' },
      5: { arrows: [{ from: 'c5', to: 'b6', color: 'green' }], squares: [{ square: 'c7', color: 'blue' }], note: 'Blue is c7, a square your king will control.' },
      7: { arrows: [{ from: 'c4', to: 'c5', color: 'green' }], squares: [{ square: 'b6', color: 'blue' }], note: 'Blue is your king, in front of the pawn.' },
      9: { arrows: [{ from: 'c5', to: 'c6', color: 'green' }], note: 'Green advances the pawn.' },
      11: { arrows: [{ from: 'c6', to: 'c7', color: 'green' }], note: 'Green advances the pawn.' },
      13: { arrows: [{ from: 'b6', to: 'b7', color: 'green' }], squares: [{ square: 'c8', color: 'blue' }], note: 'Blue is the promotion square your king covers.' },
      15: { arrows: [{ from: 'c7', to: 'c8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        e4f4: { text: paragraphs('That takes the opposition, but Black’s king returns to e6 and then d6.', 'From d6 it guards the doorway again.'), reply: 'f6e6' },
      },
    },
    completionText: paragraphs('You win.', 'The target moved, so the doorway moved too.', 'Read the position each time: find the target, then find the side the defender has just opened.'),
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
      7: paragraphs('Now go for the b4 pawn too.', 'Play Kc5.'),
      9: paragraphs('Take it.', 'Play Kxb4.'),
      11: paragraphs('Now win the pawn ending. Get your king in front of your pawn.', 'Play Ka5.'),
      13: paragraphs('Keep moving up the board.', 'Play Kb5.'),
      15: paragraphs('Keep moving up.', 'Play Ka6.'),
      17: paragraphs('Your king stands in front of the pawn.', 'Play Kb6.'),
      19: paragraphs('Now push the pawn up behind your king.', 'Play b4.'),
      21: paragraphs('Push again.', 'Play b5.'),
      23: paragraphs('Step aside so the pawn can advance.', 'Play Ka7.'),
      25: paragraphs('Push.', 'Play b6.'),
      27: paragraphs('Push again.', 'Play b7.'),
      29: paragraphs('Promote.', 'Play b8=Q+.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e5', to: 'd5', color: 'green' }, { from: 'd5', to: 'c6', color: 'blue' }], squares: [{ square: 'b6', color: 'red' }], note: 'Red is the target. Blue shows the route round to it.' },
      3: { arrows: [{ from: 'd5', to: 'c6', color: 'green' }], squares: [{ square: 'b6', color: 'red' }], note: 'Red is the target, one step away.' },
      5: { arrows: [{ from: 'c6', to: 'b6', color: 'green' }], squares: [{ square: 'b6', color: 'red' }], note: 'Red is the pawn you are taking.' },
      7: { arrows: [{ from: 'b6', to: 'c5', color: 'green' }], squares: [{ square: 'b4', color: 'red' }], note: 'Red is the next pawn.' },
      9: { arrows: [{ from: 'c5', to: 'b4', color: 'green' }], squares: [{ square: 'b4', color: 'red' }], note: 'Red is the pawn you are taking.' },
      11: { arrows: [{ from: 'b4', to: 'a5', color: 'green' }], squares: [{ square: 'b3', color: 'yellow' }], note: 'Yellow is your pawn.' },
      13: { arrows: [{ from: 'a5', to: 'b5', color: 'green' }], note: 'Green moves your king up.' },
      15: { arrows: [{ from: 'b5', to: 'a6', color: 'green' }], note: 'Green moves your king up.' },
      17: { arrows: [{ from: 'a6', to: 'b6', color: 'green' }], note: 'Green puts your king in front of the pawn.' },
      19: { arrows: [{ from: 'b3', to: 'b4', color: 'green' }], squares: [{ square: 'b6', color: 'blue' }], note: 'Blue is your king, in front of the pawn.' },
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
      1: paragraphs('A real game: Anand against Mariotti, Thessaloniki Olympiad 1988. You are White.', 'Your target is the d5 pawn.', 'Taking the opposition from g4 only draws.', 'Go round the other way, toward d4. This is the only winning move.', 'Play Ke3.'),
      3: paragraphs('Black attacks f4. Let it go: the d5 pawn matters more.', 'Play Kd4.'),
      5: paragraphs('Black took f4. Take d5, and your e-pawn is free.', 'Play Kxd5.'),
      7: paragraphs('Run with the pawn. Your king supports it.', 'Play e6.'),
      9: paragraphs('Your king guards e7.', 'Play Kd6.'),
      11: paragraphs('Push.', 'Play e7.'),
      13: paragraphs('Promote.', 'Play e8=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'f3', to: 'e3', color: 'green' }, { from: 'e3', to: 'd4', color: 'blue' }], squares: [{ square: 'd5', color: 'red' }], note: 'Red is the target. Blue shows the route round to it.' },
      3: { arrows: [{ from: 'e3', to: 'd4', color: 'green' }], squares: [{ square: 'd5', color: 'red' }, { square: 'f4', color: 'yellow' }], note: 'Red is the target. Yellow is the pawn you are giving up.' },
      5: { arrows: [{ from: 'd4', to: 'd5', color: 'green' }], squares: [{ square: 'd5', color: 'red' }], note: 'Red is the pawn you are taking.' },
      7: { arrows: [{ from: 'e5', to: 'e6', color: 'green' }], squares: [{ square: 'd5', color: 'blue' }], note: 'Blue is your king, which guards e6.' },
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
  name: 'Outflanking',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'outflank-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
