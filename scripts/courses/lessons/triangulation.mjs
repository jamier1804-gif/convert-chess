// Triangulation: the right square, reached with the wrong side to move, only
// draws. Go round a triangle of squares to arrive one move later, so the
// opponent has to move instead.
//
// Anchor: Polgar–Smyslov, Vienna 1993 (classical). White: Kd3, e4, e5; Black:
// Kd7. The key position is White Kd4 against Black Ke6: with Black to move
// White wins, with White to move it is a draw. Kd4 at once draws; Kc4 and
// then Kd4 wins. Changed variable: the back pawn on e3 gives a spare pawn
// tempo instead. Transfer: Fischer–Bisguier, US Championship 1959, a full
// three-move triangle b3–b4–a3–b3. Every claim is checked by
// scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'When the right square comes with the wrong side to move, take a longer king route so your opponent has to move instead.';
const ANCHOR = '8/3k4/8/4P3/4P3/3K4/8/8 w - - 5 62';

export const triangulationScenes = [
  {
    id: 'triangulation-tempo-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: the natural Kd4 reaches the key square with White to move, and the position is only a draw.',
    startFen: ANCHOR,
    moves: ['d3d4', 'd7e6', 'd4c5', 'e6e5'],
    coachText: {
      1: paragraphs('Welcome to Triangulation.', 'Here you learn to waste a move with your king on purpose, so your opponent has to move.', 'This is Polgar against Smyslov, Vienna 1993. You are White.', 'The front pawn on e5 needs your king to protect it.', 'The natural plan is to put your king on d4, right next to it. Test it.', 'Play Kd4.'),
      3: paragraphs('Black answered Ke6, right in front of your pawns.', 'Now look at your king’s options.', 'Black’s king covers d5, and every other king move either retreats or stops guarding e5.', 'Try to go round with Kc5.', 'Play Kc5.'),
    },
    visuals: {
      1: { arrows: [{ from: 'd3', to: 'd4', color: 'green' }], squares: [{ square: 'e5', color: 'yellow' }], note: 'Yellow is the e5 pawn, which needs your king.' },
      3: { arrows: [{ from: 'd4', to: 'c5', color: 'green' }], squares: [{ square: 'd5', color: 'red' }, { square: 'e5', color: 'yellow' }], note: 'Red is d5, covered by Black’s king. Yellow is the pawn you will leave behind.' },
    },
    completionText: paragraphs('Black took e5, and it is a draw.', 'With your king on d4 and Black’s on e6, the side to move has to give way.', 'You reached d4 one move too early, so you were the one who had to move.'),
  },
  {
    id: 'triangulation-tempo-2',
    keyMoves: [3, 9],
    distinctnessNote: 'The fix: Kc4 and then Kd4 reaches the same key position with Black to move, and White wins.',
    startFen: ANCHOR,
    moves: ['d3c4', 'd7e6', 'c4d4', 'e6e7', 'd4d5', 'e7d7', 'e5e6', 'd7e7', 'd5e5', 'e7e8', 'e5d6', 'e8d8', 'e6e7', 'd8e8', 'e4e5', 'e8f7', 'd6d7', 'f7g6', 'e7e8q'],
    coachText: {
      1: paragraphs('Same position.', 'd4 is the right square, but you want to arrive there with Black to move.', 'So take the long way: c4 first, then d4. That is two moves instead of one, around a triangle of squares.', 'Black’s king cannot reach e5 in one move, so the pawn is safe for now.', 'Play Kc4.'),
      3: paragraphs('Black went to e6 again, ready for the same defence.', 'Now Kd4 reaches the position from the last example, but this time Black has to move.', 'This is the only winning move.', 'Play Kd4.'),
      5: paragraphs('Black had to give way, and its king left e6.', 'That frees d5 for your king.', 'Play Kd5.'),
      7: paragraphs('Your king on d5 guards e6.', 'Push with check to drive Black’s king back.', 'Play e6+.'),
      9: paragraphs('Bring your king up beside the pawn.', 'Ke5 keeps guarding e6 and takes d6 and f6 away from Black’s king.', 'This is the only winning move.', 'Play Ke5.'),
      11: paragraphs('Step next to the queening square.', 'Play Kd6.'),
      13: paragraphs('Push with check.', 'Play e7+.'),
      15: paragraphs('Careful: putting your king on e6 would be stalemate.', 'Your back pawn still has a spare move, so use it to pass the turn.', 'Play e5.'),
      17: paragraphs('Black’s king had to leave e8.', 'Now your king covers the queening square.', 'Play Kd7.'),
      19: paragraphs('Promote.', 'Play e8=Q+.'),
    },
    visuals: {
      1: { arrows: [{ from: 'd3', to: 'c4', color: 'green' }, { from: 'c4', to: 'd4', color: 'blue' }], squares: [{ square: 'd4', color: 'yellow' }], note: 'Green goes to c4 now. Blue is the second step to d4, one move later.' },
      3: { arrows: [{ from: 'c4', to: 'd4', color: 'green' }], squares: [{ square: 'd4', color: 'blue' }, { square: 'e6', color: 'red' }], note: 'The same standoff as before, but now Black is the one who has to move.' },
      5: { arrows: [{ from: 'd4', to: 'd5', color: 'green' }], squares: [{ square: 'e6', color: 'yellow' }], note: 'Yellow is e6, the square Black just gave up.' },
      7: { arrows: [{ from: 'e5', to: 'e6', color: 'green' }], squares: [{ square: 'd5', color: 'blue' }], note: 'Blue is your king, which guards e6.' },
      9: { arrows: [{ from: 'd5', to: 'e5', color: 'green' }], squares: [{ square: 'd6', color: 'blue' }, { square: 'f6', color: 'blue' }], note: 'Blue shows the squares your king takes from Black.' },
      11: { arrows: [{ from: 'e5', to: 'd6', color: 'green' }], squares: [{ square: 'e7', color: 'yellow' }], note: 'Yellow is the next square for your pawn.' },
      13: { arrows: [{ from: 'e6', to: 'e7', color: 'green' }], squares: [{ square: 'd6', color: 'blue' }], note: 'Blue is your king, which guards e7.' },
      15: { arrows: [{ from: 'e4', to: 'e5', color: 'green' }], squares: [{ square: 'e6', color: 'red' }], note: 'Red is e6: your king there would stalemate Black.' },
      17: { arrows: [{ from: 'd6', to: 'd7', color: 'green' }], squares: [{ square: 'e8', color: 'blue' }], note: 'Blue is the queening square your king will cover.' },
      19: { arrows: [{ from: 'e7', to: 'e8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        d3d4: { text: paragraphs('That is the direct route you tested.', 'Black answers Ke6, you have to move, and it is a draw.'), reply: 'd7e6' },
        e5e6: { text: paragraphs('The pawn on e6 is unprotected, and Black takes it.', 'Keep the pawns where they are and solve this with the king.'), reply: 'd7e6' },
      },
    },
    completionText: paragraphs('Polgar played Kc4 in the game. Smyslov answered Kc6, and he resigned after Kd4.', 'Kd4 drew in the first example and won here.', 'The square was the same. The longer route changed who had to move.', 'That is triangulation: go round a triangle of squares to lose a move with your king.'),
  },
  {
    id: 'triangulation-tempo-3',
    practiceEligible: true,
    distinctnessNote: 'One variable changed: the back pawn starts on e3, so a pawn move passes the turn and no king triangle is needed.',
    startFen: '8/3k4/8/4P3/8/3KP3/8/8 w - - 0 1',
    moves: ['d3d4', 'd7e6', 'e3e4', 'e6d7', 'd4d5', 'd7e7', 'e5e6', 'e7e8', 'd5d6', 'e8d8', 'e6e7', 'd8e8', 'e4e5', 'e8f7', 'd6d7', 'f7g7', 'e7e8q'],
    coachText: {
      1: paragraphs('One thing changed: your back pawn is on e3 instead of e4.', 'That pawn still has a move to spare, and it will matter.', 'This time go straight to d4.', 'Play Kd4.'),
      3: paragraphs('This is the same standoff as the first example, with you to move.', 'But now you have a spare move: push the back pawn and hand the move to Black.', 'Play e4.'),
      5: paragraphs('Black had to give way.', 'The pawns now stand on e4 and e5, exactly as in the Polgar game.', 'Play Kd5.'),
      7: paragraphs('Your king on d5 guards e6.', 'Play e6.'),
      9: paragraphs('Step next to the queening square.', 'Play Kd6.'),
      11: paragraphs('Push with check.', 'Play e7+.'),
      13: paragraphs('Putting your king on e6 would be stalemate again.', 'Use the back pawn’s spare move.', 'Play e5.'),
      15: paragraphs('Now your king covers the queening square.', 'Play Kd7.'),
      17: paragraphs('Promote.', 'Play e8=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'd3', to: 'd4', color: 'green' }], squares: [{ square: 'e3', color: 'yellow' }], note: 'Yellow is the back pawn, which now has a spare move.' },
      3: { arrows: [{ from: 'e3', to: 'e4', color: 'green' }], squares: [{ square: 'd4', color: 'blue' }, { square: 'e6', color: 'red' }], note: 'The pawn move passes the turn while your king stays on d4.' },
      5: { arrows: [{ from: 'd4', to: 'd5', color: 'green' }], squares: [{ square: 'e6', color: 'yellow' }], note: 'Yellow is e6, the square Black gave up.' },
      7: { arrows: [{ from: 'e5', to: 'e6', color: 'green' }], squares: [{ square: 'd5', color: 'blue' }], note: 'Blue is your king, which guards e6.' },
      9: { arrows: [{ from: 'd5', to: 'd6', color: 'green' }], squares: [{ square: 'e7', color: 'yellow' }], note: 'Yellow is the next square for your pawn.' },
      11: { arrows: [{ from: 'e6', to: 'e7', color: 'green' }], squares: [{ square: 'd6', color: 'blue' }], note: 'Blue is your king, which guards e7.' },
      13: { arrows: [{ from: 'e4', to: 'e5', color: 'green' }], squares: [{ square: 'e6', color: 'red' }], note: 'Red is e6: your king there would stalemate Black.' },
      15: { arrows: [{ from: 'd6', to: 'd7', color: 'green' }], squares: [{ square: 'e8', color: 'blue' }], note: 'Blue is the queening square your king will cover.' },
      17: { arrows: [{ from: 'e7', to: 'e8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      3: {
        d4c5: { text: paragraphs('Your king stopped guarding e5, and Black takes it.', 'Keep the king on d4 and let the pawn pass the move.'), reply: 'e6e5' },
      },
    },
    completionText: paragraphs('With a spare pawn move, you did not need the king triangle.', 'Triangulation is one way to lose a move. A reserve pawn move is another, and it is simpler.', 'Before you triangulate, check whether a pawn can pass the move for you.'),
  },
  {
    id: 'triangulation-tempo-4',
    practiceEligible: true,
    keyMoves: [1, 3],
    distinctnessNote: 'Real game: Fischer–Bisguier, US Championship 1959. A full three-move triangle b3–b4–a3–b3 returns to the start with Black to move.',
    startFen: '8/8/1p6/8/2P5/1K1k4/1P6/8 w - - 0 56',
    moves: ['b3b4', 'd3c2', 'b4a3', 'c2d3', 'a3b3', 'd3d2', 'b3a4', 'd2c2', 'b2b4', 'c2d3', 'c4c5', 'b6c5', 'b4c5', 'd3d4', 'c5c6', 'd4d5', 'c6c7', 'd5d6', 'c7c8q'],
    coachText: {
      1: paragraphs('A new position: Fischer against Bisguier, US Championship 1959. You are White.', 'Your king on b3 guards c4, but it also blocks your b-pawn. Black’s king on d3 is waiting for it to leave.', 'If Black had the move here, every Black move would lose.', 'So go round a triangle: b4, then a3, then back to b3.', 'This is the only winning move. Play Kb4.'),
      3: paragraphs('Black’s king attacks b2.', 'Guard it from a3. This is the only winning move.', 'Play Ka3.'),
      5: paragraphs('Black’s king came back to attack c4.', 'Close the triangle.', 'Play Kb3.'),
      7: paragraphs('That was the starting position, but with Black to move, and its king had to leave d3.', 'Now c4 is no longer attacked, so your king is free to leave b3.', 'Play Ka4.'),
      9: paragraphs('The b-pawn is free to advance.', 'Play b4.'),
      11: paragraphs('Break with c5.', 'Pushing b5 instead would let Black take c4 and draw.', 'Play c5.'),
      13: paragraphs('Recapture, and you have a passed c-pawn.', 'Play bxc5.'),
      15: paragraphs('Run with the pawn. Black’s king is one step behind.', 'Play c6.'),
      17: paragraphs('Keep going.', 'Play c7.'),
      19: paragraphs('Promote.', 'Play c8=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'b3', to: 'b4', color: 'green' }, { from: 'b4', to: 'a3', color: 'blue' }, { from: 'a3', to: 'b3', color: 'blue' }], squares: [{ square: 'c4', color: 'yellow' }], note: 'Green starts the triangle. Blue shows the rest of the route back to b3.' },
      3: { arrows: [{ from: 'b4', to: 'a3', color: 'green' }], squares: [{ square: 'b2', color: 'red' }], note: 'Red is the b2 pawn, under attack.' },
      5: { arrows: [{ from: 'a3', to: 'b3', color: 'green' }], squares: [{ square: 'c4', color: 'red' }], note: 'Red is the c4 pawn, under attack again.' },
      7: { arrows: [{ from: 'b3', to: 'a4', color: 'green' }], squares: [{ square: 'd3', color: 'yellow' }], note: 'Yellow is d3, the square Black’s king had to give up.' },
      9: { arrows: [{ from: 'b2', to: 'b4', color: 'green' }], note: 'Green advances the b-pawn.' },
      11: { arrows: [{ from: 'c4', to: 'c5', color: 'green' }], squares: [{ square: 'b6', color: 'red' }], note: 'Red is Black’s pawn, which the break removes.' },
      13: { arrows: [{ from: 'b4', to: 'c5', color: 'green' }], note: 'Green recaptures.' },
      15: { arrows: [{ from: 'c5', to: 'c6', color: 'green' }], squares: [{ square: 'c8', color: 'yellow' }], note: 'Yellow is the queening square.' },
      17: { arrows: [{ from: 'c6', to: 'c7', color: 'green' }], squares: [{ square: 'c8', color: 'yellow' }], note: 'Yellow is the queening square.' },
      19: { arrows: [{ from: 'c7', to: 'c8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        c4c5: { text: paragraphs('Black takes on c5, and your extra pawn is gone.', 'Keep the pawns and use your king.'), reply: 'b6c5' },
        b3a4: { text: paragraphs('Your king stopped guarding c4, and Black takes it.', 'Go round the triangle from b4 instead.'), reply: 'd3c4' },
      },
      11: {
        b4b5: { text: paragraphs('Black takes c4, and the position is a draw.', 'Break with c5 instead.'), reply: 'd3c4' },
      },
    },
    completionText: paragraphs('Fischer played this exact triangle, and Bisguier resigned after b4.', 'Three king moves brought the king back to b3, and the move had passed to Black.', 'When a position would be better with your opponent to move, look for a triangle that lets your king return to the same square.'),
  },
].map((scene, index, all) => ({
  name: 'Triangulation',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'triangulation-tempo-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
