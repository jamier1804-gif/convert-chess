// Outflanking: when the defending king blocks one side, step round it on
// the other side, one square at a time, until you reach the target.
//
// Anchor: pawns fixed on e5/e6; White Kc5, Black Kd7 (just gave way from c7);
// White to move. Kd4, following Black's king, draws; Kb6 goes round the far
// side and the dance Kc6, Kc7, Kd6, Kd7 wins e6. Changed variable: Black's
// king stepped to b7 instead, so Kd6 walks straight in. Real games:
// Botvinnik–Flohr, USSR Championship 1944 (Kf5 draws, Kd5 and Kc6 win) and
// Anand–Mariotti, Thessaloniki Olympiad 1988 (Kg4 draws, Ke3 wins). Every
// claim is checked by scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'When the defending king blocks one side, step round it on the other side, one square at a time, until you reach the target.';
const ANCHOR = '8/3k4/4p3/2K1P3/8/8/8/8 w - - 0 1';

export const outflankingScenes = [
  {
    id: 'outflank-round-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: following Black’s king toward the kingside lets it come straight back, and the position is a draw.',
    startFen: ANCHOR,
    moves: ['c5d4', 'd7c6', 'd4e4', 'c6c5'],
    coachText: {
      1: paragraphs('Welcome to Outflanking.', 'When the defending king blocks you on one side, step round it on the other side.', 'Your target is the e6 pawn. Black’s king had to give way, and it stepped from c7 to d7.', 'A natural idea is to follow it toward the kingside. Test it.', 'Play Kd4.'),
      3: paragraphs('Black’s king came straight back to c6.', 'Try to go round the kingside instead.', 'Play Ke4.'),
    },
    visuals: {
      1: { arrows: [{ from: 'c5', to: 'd4', color: 'green' }], squares: [{ square: 'e6', color: 'red' }, { square: 'd7', color: 'yellow' }], note: 'Red is the target. Yellow is Black’s king, which just stepped toward it.' },
      3: { arrows: [{ from: 'd4', to: 'e4', color: 'green' }], squares: [{ square: 'c6', color: 'red' }], note: 'Red is Black’s king, back in front of you.' },
    },
    completionText: paragraphs('A draw.', 'Black’s king kept facing you, and you never got past it.', 'You went toward the side where Black’s king already was.'),
  },
  {
    id: 'outflank-round-2',
    distinctnessNote: 'The fix: Kb6, round the side Black’s king just left. Each sidestep forces it to give ground again until e6 falls.',
    startFen: ANCHOR,
    moves: ['c5b6', 'd7d8', 'b6c6', 'd8e7', 'c6c7', 'e7e8', 'c7d6', 'e8f7', 'd6d7', 'f7f8', 'd7e6', 'f8e8', 'e6f6', 'e8f8', 'e5e6', 'f8e8', 'e6e7', 'e8d7', 'f6f7', 'd7d6', 'e7e8q'],
    coachText: {
      1: paragraphs('Same position.', 'Black’s king stepped to d7, toward the kingside.', 'So go round the other side, behind it.', 'Play Kb6.'),
      3: paragraphs('Black’s king stepped back to d8 to keep you out of c7.', 'Keep going round.', 'Play Kc6.'),
      5: paragraphs('Black’s king moved to e7 to guard d7 and d6.', 'Step round again.', 'Play Kc7.'),
      7: paragraphs('Black had to give more ground.', 'Now d6 is free.', 'Play Kd6.'),
      9: paragraphs('Black’s king is pushed to f7.', 'Keep stepping round.', 'Play Kd7.'),
      11: paragraphs('Black’s king ran out of squares that guard e6.', 'Take the pawn.', 'Play Kxe6.'),
      13: paragraphs('Now win with your own pawn. Get your king beside it.', 'Play Kf6.'),
      15: paragraphs('Your king guards e7. Push.', 'Play e6.'),
      17: paragraphs('Push again.', 'Play e7.'),
      19: paragraphs('Cover the promotion square.', 'Play Kf7.'),
      21: paragraphs('Promote.', 'Play e8=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'c5', to: 'b6', color: 'green' }, { from: 'b6', to: 'c7', color: 'blue' }], squares: [{ square: 'e6', color: 'red' }], note: 'Blue shows your route round the queenside. Red is the target.' },
      3: { arrows: [{ from: 'b6', to: 'c6', color: 'green' }], squares: [{ square: 'd6', color: 'yellow' }, { square: 'c7', color: 'yellow' }], note: 'Yellow shows the squares you are working toward.' },
      5: { arrows: [{ from: 'c6', to: 'c7', color: 'green' }], squares: [{ square: 'd7', color: 'yellow' }], note: 'Yellow is d7, your next doorway.' },
      7: { arrows: [{ from: 'c7', to: 'd6', color: 'green' }], squares: [{ square: 'e6', color: 'red' }], note: 'Red is the target, now next to your king.' },
      9: { arrows: [{ from: 'd6', to: 'd7', color: 'green' }], squares: [{ square: 'e6', color: 'red' }], note: 'Red is the target. Your king keeps edging round it.' },
      11: { arrows: [{ from: 'd7', to: 'e6', color: 'green' }], squares: [{ square: 'e6', color: 'red' }], note: 'Red is the pawn you are taking.' },
      13: { arrows: [{ from: 'e6', to: 'f6', color: 'green' }], squares: [{ square: 'e7', color: 'blue' }], note: 'Blue is e7, which your king will guard.' },
      15: { arrows: [{ from: 'e5', to: 'e6', color: 'green' }], note: 'Green advances the pawn.' },
      17: { arrows: [{ from: 'e6', to: 'e7', color: 'green' }], note: 'Green advances the pawn.' },
      19: { arrows: [{ from: 'f6', to: 'f7', color: 'green' }], squares: [{ square: 'e8', color: 'blue' }], note: 'Blue is the promotion square your king covers.' },
      21: { arrows: [{ from: 'e7', to: 'e8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        c5d4: { text: paragraphs('That is the move you tested.', 'Black’s king comes back to c6 and keeps facing you.'), reply: 'd7c6' },
      },
    },
    completionText: paragraphs('You win.', 'Every time Black’s king blocked one side, you stepped round the other.', 'That is outflanking: when the defender blocks one side, go round the opposite side.'),
  },
  {
    id: 'outflank-round-3',
    practiceEligible: true,
    distinctnessNote: 'One variable changed: Black’s king stepped to b7, away from the target, so the doorway at d6 is open and you walk straight in.',
    startFen: '8/1k6/4p3/2K1P3/8/8/8/8 w - - 0 1',
    moves: ['c5d6', 'b7c8', 'd6e6', 'c8d8', 'e6f7', 'd8d7', 'e5e6', 'd7d6', 'e6e7', 'd6d7', 'e7e8q'],
    coachText: {
      1: paragraphs('One thing changed: Black’s king stepped to b7 instead of d7.', 'It moved away from the target, so the side it left is now open.', 'Walk straight in.', 'Play Kd6.'),
      3: paragraphs('Take the pawn.', 'Play Kxe6.'),
      5: paragraphs('Get beside your pawn’s path.', 'Play Kf7.'),
      7: paragraphs('Your king guards e6 and e7. Push, with check.', 'Play e6+.'),
      9: paragraphs('Push again.', 'Play e7.'),
      11: paragraphs('Your king covers e8. Promote, with check.', 'Play e8=Q+.'),
    },
    visuals: {
      1: { arrows: [{ from: 'c5', to: 'd6', color: 'green' }], squares: [{ square: 'e6', color: 'red' }, { square: 'b7', color: 'yellow' }], note: 'Yellow is Black’s king, now on the far side. Red is the target.' },
      3: { arrows: [{ from: 'd6', to: 'e6', color: 'green' }], note: 'Green takes the pawn.' },
      5: { arrows: [{ from: 'e6', to: 'f7', color: 'green' }], squares: [{ square: 'e8', color: 'blue' }], note: 'Blue is the promotion square your king will cover.' },
      7: { arrows: [{ from: 'e5', to: 'e6', color: 'green' }], note: 'Green advances the pawn.' },
      9: { arrows: [{ from: 'e6', to: 'e7', color: 'green' }], note: 'Green advances the pawn.' },
      11: { arrows: [{ from: 'e7', to: 'e8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    completionText: paragraphs('You win.', 'Black stepped the other way this time, so the open side was right next to the target.', 'Always read which side the defender has just given up.'),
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
  sequenceId: 'outflank-round-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
