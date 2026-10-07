// Promoting a Passed Pawn: when should the passer advance, and when should
// the king improve first? Built on the Distant Opposition model.
//
// Every position is from a master game (PGN Mentor collections) or a
// one-square change of one, and every claim is checked by
// scripts/courses/lib/verifyLesson.mjs at build time. Where a game ended by
// resignation, the line continues with tablebase-verified play and the copy
// says so.
//
// Anchor: Kupreichik–Smyslov, USSR Championship 1976. e5 draws (Black's king
// goes to f5 and White's king cannot use e4); Ke3 is the only winning move;
// after ...Kg4 the same push wins, and Kd4 is again the only winning move.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Learn when a passed pawn should advance, and when your king must improve first.';
const ANCHOR = '8/8/8/6k1/4P2p/5K2/6P1/8 w - - 1 91';

export const promotingPassedPawnScenes = [
  {
    id: 'promoting-passed-pawn-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: e5 in Kupreichik–Smyslov lets Black’s king attack the pawn before White’s king can support it.',
    startFen: ANCHOR,
    moves: ['e4e5', 'g5f5', 'f3e3', 'f5e5'],
    coachText: {
      1: paragraphs('This position is from Kupreichik against Smyslov, USSR Championship 1976. You are White.', 'You have a passed e-pawn, and the obvious move is to push it.', 'Test that idea first.', 'Play e5.'),
      3: paragraphs('Black’s king stepped to f5 and attacks your pawn.', 'Your king cannot come to e4 to defend it, because e4 is next to Black’s king.', 'Bring the king closer anyway and see what happens.', 'Play Ke3.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e4', to: 'e5', color: 'green' }], squares: [{ square: 'g5', color: 'red' }], note: 'Green is the push we are testing. Red is Black’s king.' },
      3: { arrows: [{ from: 'f5', to: 'e5', color: 'red' }], squares: [{ square: 'e4', color: 'yellow' }], note: 'Red shows Black’s king attacking the pawn. Yellow is e4, where your king is not allowed to go.' },
    },
    completionText: paragraphs('The pawn falls, and the win is gone.', 'Pushing let Black’s king attack the pawn before your king could support it.'),
  },
  {
    id: 'promoting-passed-pawn-2',
    keyMoves: [1, 5],
    distinctnessNote: 'The fix: Ke3 first, then the same push wins, because the king can defend the pawn from d4.',
    startFen: ANCHOR,
    moves: ['f3e3', 'g5g4', 'e4e5', 'g4f5', 'e3d4'],
    coachText: {
      1: paragraphs('Same position.', 'Before pushing, bring the king to e3. From there it can reach d4 and protect the pawn on e5.', 'This is the only move that wins.', 'Play Ke3.'),
      3: paragraphs('Black’s king went to g4.', 'Now the push works: if Black’s king comes to f5, your king can defend the pawn from d4.', 'Play e5.'),
      5: paragraphs('Black’s king attacks the pawn, just as before.', 'This time your king defends it from d4. Again, this is the only winning move.', 'Play Kd4.'),
    },
    visuals: {
      1: { arrows: [{ from: 'f3', to: 'e3', color: 'green' }], squares: [{ square: 'd4', color: 'blue' }, { square: 'e5', color: 'yellow' }], note: 'Blue is d4, where your king can support the pawn. Yellow is the pawn’s next square.' },
      3: { arrows: [{ from: 'e4', to: 'e5', color: 'green' }, { from: 'e3', to: 'd4', color: 'blue' }], note: 'Green is the push. Blue shows your king ready to defend from d4.' },
      5: { arrows: [{ from: 'e3', to: 'd4', color: 'green' }, { from: 'f5', to: 'e5', color: 'red' }], note: 'Red is Black’s attack on the pawn. Green is your king defending it.' },
    },
    refutations: {
      1: {
        e4e5: { text: paragraphs('You tested this already.', 'Black’s king goes to f5 and wins the pawn.'), reply: 'g5f5' },
        g2g4: { text: paragraphs('Black captures en passant: the h4-pawn takes on g3.', 'The win is gone. Bring the king first.'), reply: 'h4g3' },
      },
    },
    completionText: paragraphs('Kupreichik played Ke3 and then e5, and Smyslov resigned. The last move shows why.', 'The push that drew one move earlier now wins, because the king was ready to support it.', 'Before you push, make sure your king can protect the pawn’s next square.'),
  },
  {
    id: 'promoting-passed-pawn-3',
    practiceEligible: true,
    distinctnessNote: 'One variable changed: with Black’s king on h5, e5 wins at once; later the push must wait for the king again.',
    startFen: '8/8/8/7k/4P2p/5K2/6P1/8 w - - 0 1',
    moves: ['e4e5', 'h5g6', 'f3e4', 'g6f7', 'e4d5', 'f7e7', 'e5e6'],
    coachText: {
      1: paragraphs('One thing changed: Black’s king starts on h5 instead of g5.', 'It is now one move further from f5, so it cannot attack the pawn in time.', 'Here the push works at once.', 'Play e5.'),
      3: paragraphs('Bring the king beside the pawn before pushing it again.', 'Play Ke4.'),
      5: paragraphs('Pushing e6 now would only draw, because the pawn would run ahead of its king.', 'Bring the king to d5 first.', 'Play Kd5.'),
      7: paragraphs('With your king on d5, the pawn’s next square is protected.', 'Now the push wins.', 'Play e6.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e4', to: 'e5', color: 'green' }], squares: [{ square: 'h5', color: 'red' }, { square: 'f5', color: 'yellow' }], note: 'Red is Black’s king. Yellow is f5, which it can no longer reach in time.' },
      3: { arrows: [{ from: 'f3', to: 'e4', color: 'green' }], note: 'Green brings the king beside the pawn.' },
      5: { arrows: [{ from: 'e4', to: 'd5', color: 'green' }], squares: [{ square: 'e6', color: 'yellow' }], note: 'Yellow is the pawn’s next square. Your king goes to d5 to protect it.' },
      7: { arrows: [{ from: 'e5', to: 'e6', color: 'green' }, { from: 'd5', to: 'e6', color: 'blue' }], note: 'Blue shows your king protecting e6.' },
    },
    refutations: {
      5: { e5e6: paragraphs('The pawn ran ahead of its king.', 'Black’s king blocks it, and the win is gone. Bring the king to d5 first.') },
    },
    completionText: paragraphs('One square changed the timing of every push.', 'Each push needs your king close enough to protect the pawn’s next square.'),
  },
  {
    id: 'promoting-passed-pawn-4',
    practiceEligible: true,
    keyMoves: [1],
    distinctnessNote: 'Real game: Fischer–Bisguier, US Championship 1958. The king walks four times before the pawn moves once.',
    startFen: '8/3k4/8/1P6/K7/8/8/8 w - - 0 83',
    moves: ['a4a5', 'd7c7', 'a5a6', 'c7b8', 'a6b6', 'b8c8', 'b6a7', 'c8c7', 'b5b6', 'c7c8', 'b6b7', 'c8d7', 'b7b8q'],
    coachText: {
      1: paragraphs('A real game: Fischer against Bisguier, US Championship 1958. You are White.', 'Pushing b6 lets Black’s king come in front of the pawn, and it is only a draw.', 'Fischer brought his king forward first. Ka5 is the only winning move.', 'Play Ka5.'),
      3: paragraphs('Keep the king ahead of the pawn. Pushing would still only draw.', 'Play Ka6.'),
      5: paragraphs('Your king keeps taking squares in front of the pawn.', 'Play Kb6.'),
      7: paragraphs('One more step, and your king will guard b8, the promotion square.', 'Play Ka7.'),
      9: paragraphs('Bisguier resigned here. Your king guards b8, so the pawn can now run.', 'Play b6+.'),
      11: paragraphs('Keep pushing with check.', 'Play b7+.'),
      13: paragraphs('Your king guards b8, so the pawn promotes safely.', 'Play b8=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'a4', to: 'a5', color: 'green' }], squares: [{ square: 'b6', color: 'yellow' }], note: 'Yellow is the pawn’s next square. The king goes first.' },
      3: { arrows: [{ from: 'a5', to: 'a6', color: 'green' }], note: 'Green keeps the king ahead of the pawn.' },
      5: { arrows: [{ from: 'a6', to: 'b6', color: 'green' }], note: 'Green takes another square in front of the pawn.' },
      7: { arrows: [{ from: 'b6', to: 'a7', color: 'green' }], squares: [{ square: 'b8', color: 'blue' }], note: 'Blue is b8, the promotion square your king will guard.' },
      9: { arrows: [{ from: 'b5', to: 'b6', color: 'green' }, { from: 'a7', to: 'b8', color: 'blue' }], note: 'Blue shows your king guarding b8.' },
      11: { arrows: [{ from: 'b6', to: 'b7', color: 'green' }], note: 'Green pushes with check.' },
      13: { arrows: [{ from: 'b7', to: 'b8', color: 'green' }], note: 'Green promotes on a square your king guards.' },
    },
    refutations: {
      1: { b5b6: { text: paragraphs('Black’s king comes to c6, in front of the pawn’s path.', 'It is only a draw. Bring the king first.'), reply: 'd7c6' } },
    },
    completionText: paragraphs('Fischer’s king walked four times before the pawn moved once.', 'The pawn only ran when the king guarded its promotion square.'),
  },
  {
    id: 'promoting-passed-pawn-5',
    practiceEligible: true,
    distinctnessNote: 'Real game: Smyslov–Ivkov, 1962. e6 draws; Smyslov’s king clears the path first.',
    startFen: '8/7p/8/4P1k1/3K4/8/8/8 w - - 0 52',
    moves: ['d4d5', 'g5g6', 'd5c6', 'g6f5', 'c6d6', 'f5e4', 'e5e6', 'e4f4', 'e6e7', 'h7h5', 'e7e8q'],
    coachText: {
      1: paragraphs('A real game: Smyslov against Ivkov, 1962. You are White.', 'Pushing e6 only draws.', 'Smyslov played Kd5, bringing his king toward the pawn’s path first.', 'Play Kd5.'),
      3: paragraphs('Ivkov resigned here. The rest shows the plan.', 'Your king heads for the squares in front of the pawn.', 'Play Kc6.'),
      5: paragraphs('Your king reaches d6, beside the pawn’s next square.', 'Play Kd6.'),
      7: paragraphs('Your king now protects e6 and e7.', 'The pawn can advance.', 'Play e6.'),
      9: paragraphs('Keep going. Black’s king is too far away to stop it.', 'Play e7.'),
      11: paragraphs('The pawn promotes.', 'Play e8=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'd4', to: 'd5', color: 'green' }], squares: [{ square: 'e6', color: 'yellow' }], note: 'Yellow is the pawn’s next square. The king goes first.' },
      3: { arrows: [{ from: 'd5', to: 'c6', color: 'green' }], note: 'Green heads for the squares in front of the pawn.' },
      5: { arrows: [{ from: 'c6', to: 'd6', color: 'green' }], squares: [{ square: 'e7', color: 'blue' }, { square: 'e6', color: 'blue' }], note: 'Blue are the squares your king will protect.' },
      7: { arrows: [{ from: 'e5', to: 'e6', color: 'green' }, { from: 'd6', to: 'e7', color: 'blue' }], note: 'Blue shows your king guarding the pawn’s path.' },
      9: { arrows: [{ from: 'e6', to: 'e7', color: 'green' }], note: 'Green keeps the pawn moving.' },
      11: { arrows: [{ from: 'e7', to: 'e8', color: 'green' }], note: 'Green promotes.' },
    },
    refutations: {
      1: { e5e6: paragraphs('The pawn runs ahead of its king.', 'Without your king’s support, Black holds the draw. Bring the king first.') },
    },
    completionText: paragraphs('Smyslov won the game.', 'He moved the king until it guarded the pawn’s path, and only then pushed.'),
  },
  {
    id: 'promoting-passed-pawn-6',
    practiceEligible: true,
    learnerSide: 'black',
    distinctnessNote: 'Real game: Burn–Rubinstein, 1912. ...g5 draws; the king leads the pawn to promotion.',
    startFen: '8/8/6p1/8/5k2/8/4K3/8 b - - 3 64',
    moves: ['f4g3', 'e2e1', 'g6g5', 'e1f1', 'g3h2', 'f1e1', 'g5g4', 'e1d1', 'g4g3', 'd1c2', 'g3g2', 'c2d3', 'g2g1q'],
    coachText: {
      1: paragraphs('A real game: Burn against Rubinstein, 1912. You are Black.', 'Pushing g5 only draws.', 'Rubinstein played Kg3, taking his king ahead of the pawn.', 'Play Kg3.'),
      3: paragraphs('Burn resigned here. The rest shows why.', 'Your king is in front, so the pawn can follow it.', 'Play g5.'),
      5: paragraphs('Your king takes the square in front of the pawn’s path.', 'Play Kh2.'),
      7: paragraphs('White’s king cannot reach the pawn’s path.', 'Play g4.'),
      9: paragraphs('Keep pushing.', 'Play g3.'),
      11: paragraphs('Your king guards g1, the promotion square.', 'Play g2.'),
      13: paragraphs('The pawn promotes.', 'Play g1=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'f4', to: 'g3', color: 'green' }], squares: [{ square: 'g5', color: 'yellow' }], note: 'Yellow is the pawn’s next square. The king goes first.' },
      3: { arrows: [{ from: 'g6', to: 'g5', color: 'green' }], note: 'Green: the pawn follows its king.' },
      5: { arrows: [{ from: 'g3', to: 'h2', color: 'green' }], squares: [{ square: 'g1', color: 'blue' }], note: 'Blue is g1, the promotion square your king will guard.' },
      7: { arrows: [{ from: 'g5', to: 'g4', color: 'green' }], note: 'Green keeps the pawn moving.' },
      9: { arrows: [{ from: 'g4', to: 'g3', color: 'green' }], note: 'Green keeps the pawn moving.' },
      11: { arrows: [{ from: 'g3', to: 'g2', color: 'green' }, { from: 'h2', to: 'g1', color: 'blue' }], note: 'Blue shows your king guarding g1.' },
      13: { arrows: [{ from: 'g2', to: 'g1', color: 'green' }], note: 'Green promotes.' },
    },
    refutations: {
      1: { g6g5: paragraphs('The pawn runs ahead of its king.', 'Without your king’s support, White holds the draw. Bring the king first.') },
    },
    completionText: paragraphs('Rubinstein won the game.', 'His king went first and guarded the promotion square, and the pawn followed.', 'When the defending king can stop the pawn, the king leads and the pawn follows.'),
  },
].map((scene, index, all) => ({
  name: 'Promoting a Passed Pawn',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'promoting-passed-pawn-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
