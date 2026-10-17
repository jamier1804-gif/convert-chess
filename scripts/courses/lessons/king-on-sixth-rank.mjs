// King on the Sixth Rank: with the king on the sixth rank in front of its
// pawn, the ending is won whoever is to move, even with the pawn far behind.
// Knight pawns need care with stalemate; rook pawns are the exception.
//
// Follows a video lesson, line for line, as supplied by the course author.
// Example 1 (Black to move, starting after ...Kd8): Kf7 steps round and the
// pawn queens. Example 2 (White to move): Kd6 steps aside first. Example 3:
// the pawn starts on e2. Example 4: with a knight pawn, Kc6? allows two
// stalemate traps (it still wins with care); Ka6! goes round the outside and
// avoids them. Example 5: the rook pawn only
// draws. Last: the real game Fischer–Bisguier, US Championship 1958.
// Every claim is checked by scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'A king on the sixth rank ahead of its pawn wins whoever is to move, unless it is a rook pawn; with a knight pawn, beware of stalemate.';
const KNIGHT_PAWN = '1k6/8/1K6/1P6/8/8/8/8 w - - 0 1';
const go = (from, to, extra = {}) => ({ arrows: [{ from, to, color: 'green' }], ...extra });

export const kingOnSixthRankScenes = [
  {
    id: 'king-sixth-1',
    distinctnessNote: 'Example 1: White’s king is on e6 in front of the pawn and Black had to move. After ...Kd8, Kf7 steps round, clears the pawn’s path, and it queens.',
    startFen: '3k4/8/4K3/4P3/8/8/8/8 w - - 1 2',
    moves: ['e6f7', 'd8d7', 'e5e6', 'd7d8', 'e6e7', 'd8d7', 'e7e8q'],
    coachText: {
      1: paragraphs('Welcome to the Sixth-Rank Rule.', 'Get your king to the sixth rank ahead of its pawn and you win, no matter whose move it is, except with a rook pawn.', 'Once you recognise this setup, you do not need to calculate from scratch.', 'You are White. Black had to move and went to d8.', 'Step round on the other side: your king clears the pawn’s path.', 'Play Kf7.'),
      3: paragraphs(
        'Black’s king came back to d7, next to the pawn’s path.',
        'Your king on f7 guards e7 and e8, so the pawn can walk up.',
        'Push with check.',
        'Play e6+.',
      ),
      5: paragraphs(
        'Black’s king went back to d8, but it can never get in front of the pawn.',
        'Push again, with check.',
        'Play e7+.',
      ),
      7: paragraphs(
        'Your king on f7 guards e8, so the pawn promotes safely.',
        'Promote, with check.',
        'Play e8=Q+.',
      ),
    },
    visuals: {
      1: go('e6', 'f7', { squares: [{ square: 'e7', color: 'blue' }, { square: 'e8', color: 'blue' }], note: 'Blue shows the pawn’s path, covered by your king.' }),
      3: go('e5', 'e6'),
      5: go('e6', 'e7'),
      7: go('e7', 'e8'),
    },
    completionText: paragraphs('You win.', 'Your king stepped round the defending king and cleared the way for the pawn.', 'If Black had gone to f8 instead, the same idea works from the other side.'),
  },
  {
    id: 'king-sixth-2',
    distinctnessNote: 'Example 2: the same position with White to move. The king steps aside with Kd6, the pawn advances, and Kd7 covers the queening square.',
    startFen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1',
    moves: ['e6d6', 'e8d8', 'e5e6', 'd8e8', 'e6e7', 'e8f7', 'd6d7', 'f7f6', 'e7e8q'],
    coachText: {
      1: paragraphs('Same position, but now it is your move. The rule says you still win.', 'First get your king out of the pawn’s way.', 'Going to d6 or to f6 both win.', 'Play Kd6.'),
      3: paragraphs(
        'Black’s king went to d8.',
        'With your king on d6 beside its path, the pawn can advance.',
        'Play e6.',
      ),
      5: paragraphs(
        'Black’s king moved back in front of the pawn.',
        'Your king guards e7, so push again.',
        'Play e7.',
      ),
      7: paragraphs(
        'Black’s king stepped to f7 to attack the pawn, but your king protects it.',
        'At the right moment, step back in front: from d7 your king guards both the pawn and e8.',
        'Play Kd7.',
      ),
      9: paragraphs(
        'Black’s king cannot stop it.',
        'Promote.',
        'Play e8=Q.',
      ),
    },
    visuals: {
      1: go('e6', 'd6', { squares: [{ square: 'f6', color: 'yellow' }], note: 'Yellow is f6, which also wins.' }),
      3: go('e5', 'e6'),
      5: go('e6', 'e7'),
      7: go('d6', 'd7', { squares: [{ square: 'e8', color: 'blue' }], note: 'Blue is the queening square your king covers.' }),
      9: go('e7', 'e8'),
    },
    completionText: paragraphs('You win.', 'The king stepped aside, let the pawn advance, and came back in front at the right moment.'),
  },
  {
    id: 'king-sixth-3',
    distinctnessNote: 'Example 3: the pawn is still back on e2, but the king has already reached e6. It does not matter: White marches the pawn up and wins.',
    startFen: '4k3/8/4K3/8/8/8/4P3/8 w - - 0 1',
    moves: ['e2e4', 'e8d8', 'e4e5', 'd8e8', 'e6f6', 'e8f8', 'e5e6', 'f8e8', 'e6e7', 'e8d7', 'f6f7', 'd7d6', 'e7e8q'],
    coachText: {
      1: paragraphs('A new position: your king is already on e6, but your pawn is still back on e2.', 'That does not change anything: once the king is on the sixth rank in front, the pawn’s distance does not matter.', 'March it up.', 'Play e4.'),
      3: paragraphs(
        'Black’s king just waits on the back rank.',
        'Keep the pawn coming.',
        'Play e5.',
      ),
      5: paragraphs(
        'This is the same position as the last example, with you to move.',
        'Step aside to let the pawn through.',
        'Play Kf6.',
      ),
      7: paragraphs(
        'Black’s king mirrored you, going to f8.',
        'Your king on f6 covers e6 and e7, so push.',
        'Play e6.',
      ),
      9: paragraphs(
        'Black’s king returned to e8.',
        'Push again: on e7 the pawn is protected by your king.',
        'Play e7.',
      ),
      11: paragraphs(
        'Black’s king attacks the pawn from d7.',
        'Step to f7: your king protects the pawn and guards e8.',
        'Play Kf7.',
      ),
      13: paragraphs(
        'Black’s king has nothing left.',
        'Promote.',
        'Play e8=Q.',
      ),
    },
    visuals: {
      1: go('e2', 'e4', { arrows: [{ from: 'e2', to: 'e4', color: 'green' }, { from: 'e4', to: 'e5', color: 'blue' }], note: 'Blue is the pawn’s way up to your king.' }),
      3: go('e4', 'e5'),
      5: go('e6', 'f6'),
      7: go('e5', 'e6'),
      9: go('e6', 'e7'),
      11: go('f6', 'f7', { squares: [{ square: 'e8', color: 'blue' }], note: 'Blue is the queening square your king covers.' }),
      13: go('e7', 'e8'),
    },
    completionText: paragraphs('You win.', 'The king’s square is what matters, not where the pawn starts.'),
  },
  {
    id: 'king-sixth-4',
    sceneRole: 'experiment',
    distinctnessNote: 'Example 4, experiment: with a knight pawn, pushing b6+ too early throws the win away. After Kc6 Ka7 only Kc7! wins; after b6+ Ka8 every White move draws.',
    startFen: KNIGHT_PAWN,
    moves: ['b6c6', 'b8a7', 'b5b6', 'a7a8', 'c6c7'],
    betterMoves: {
      3: {
        c6c7: paragraphs('Kc7 is the only move that keeps the win: it keeps the pawn on b5.', 'Pushing with check looks natural, so test it. Play b6+.'),
      },
    },
    coachText: {
      1: paragraphs('A new position: a knight pawn, on the b-file.', 'Knight pawns still win under the rule, but near the edge there are stalemate tricks.', 'Test the central route and see where the traps are.', 'Play Kc6.'),
      3: paragraphs(
        'Black’s king ran toward the corner.',
        'Pushing with check looks natural, so test it.',
        'Play b6+.',
      ),
      5: paragraphs(
        'Black’s king is in the corner.',
        'Taking b8 away from it looks like the natural way to finish.',
        'Play Kc7.',
      ),
    },
    visuals: {
      1: go('b6', 'c6', { squares: [{ square: 'a7', color: 'red' }], note: 'Red is a7, where Black’s king runs.' }),
      3: go('b5', 'b6'),
      5: go('c6', 'c7'),
    },
    completionText: paragraphs('Stalemate: a draw.', 'The real mistake came one move earlier: b6+ drove Black’s king into the corner, and from there every White move only draws.', 'After Kc6 Ka7, Kc7! (keeping the pawn on b5) still wins.'),
  },
  {
    id: 'king-sixth-5',
    sceneRole: 'experiment',
    distinctnessNote: 'Example 5, experiment: after Kc6 Ka7 b6+ Ka8 the other try, b7+ Kb8 Kb6, is stalemate too; the win was already gone after b6+.',
    startFen: KNIGHT_PAWN,
    moves: ['b6c6', 'b8a7', 'b5b6', 'a7a8', 'b6b7', 'a8b8', 'c6b6'],
    betterMoves: {
      3: {
        c6c7: paragraphs('Kc7 is the only move that keeps the win: it keeps the pawn on b5.', 'Pushing with check looks natural, so test it. Play b6+.'),
      },
    },
    coachText: {
      1: paragraphs(
        'Same position.',
        'Take the central route again, and this time try a different finish.',
        'Play Kc6.',
      ),
      3: paragraphs(
        'Black’s king ran toward the corner again.',
        'Pushing with check looks natural, so test it.',
        'Play b6+.',
      ),
      5: paragraphs('Try a different way: push again with check.', 'Play b7+.'),
      7: paragraphs(
        'Black’s king went back to b8, right in front of the pawn.',
        'Support the pawn with your king.',
        'Play Kb6.',
      ),
    },
    visuals: {
      1: go('b6', 'c6'),
      3: go('b5', 'b6'),
      5: go('b6', 'b7'),
      7: go('c6', 'b6'),
    },
    completionText: paragraphs('Stalemate again.', 'Once the pawn reached b6 with Black’s king in the corner, the win was already gone, whichever way you push.', 'Keep the pawn back and use your king first: after Kc6 Ka7, Kc7! wins.'),
  },
  {
    id: 'king-sixth-6',
    practiceEligible: true,
    distinctnessNote: 'Example 4, the safe way: Ka6 approaches from the outside and leaves Black’s king room, so the stalemate tricks never appear.',
    startFen: KNIGHT_PAWN,
    moves: ['b6a6', 'b8a8', 'b5b6', 'a8b8', 'b6b7', 'b8c7', 'a6a7', 'c7d7', 'b7b8q'],
    coachText: {
      1: paragraphs('Same position.', 'Go round the outside instead, and deliberately leave Black’s king room to move.', 'With your king on the a-file, Black is never stalemated, so you can keep improving your position.', 'Play Ka6.'),
      3: paragraphs(
        'Black’s king went into the corner, but it still has b8 to move to.',
        'Push.',
        'Play b6.',
      ),
      5: paragraphs(
        'Black’s king stepped in front of the pawn.',
        'Push again: your king protects b7, and Black’s king still has a square, so there is no stalemate.',
        'Play b7.',
      ),
      7: paragraphs('Black’s king had to step aside.', 'Cover the queening square.', 'Play Ka7.'),
      9: paragraphs(
        'Black’s king is too far away now.',
        'Promote.',
        'Play b8=Q.',
      ),
    },
    visuals: {
      1: go('b6', 'a6', { squares: [{ square: 'c7', color: 'blue' }, { square: 'c8', color: 'blue' }], note: 'Blue shows the room you leave Black’s king.' }),
      3: go('b5', 'b6'),
      5: go('b6', 'b7'),
      7: go('a6', 'a7'),
      9: go('b7', 'b8'),
    },
    completionText: paragraphs('You win.', 'With a knight pawn, the outside route keeps the stalemate tricks away.'),
  },
  {
    id: 'king-sixth-7',
    distinctnessNote: 'Example 5: the rook-pawn exception. The king stands on the sixth rank ahead of the a-pawn, but there is no file beyond the a-file, and a7 is stalemate.',
    startFen: 'k7/8/K7/P7/8/8/8/8 w - - 0 1',
    moves: ['a6b6', 'a8b8', 'a5a6', 'b8a8', 'a6a7'],
    coachText: {
      1: paragraphs('A new position: the same setup with a rook pawn.', 'Your king has reached the sixth rank ahead of its pawn, so play for the win.', 'Play Kb6.'),
      3: paragraphs(
        'Black’s king is guarding the corner from b8.',
        'Push.',
        'Play a6.',
      ),
      5: paragraphs(
        'Black’s king slipped into the corner.',
        'Push again, and see what happens.',
        'Play a7.',
      ),
    },
    visuals: {
      1: go('a6', 'b6'),
      3: go('a5', 'a6'),
      5: go('a6', 'a7'),
    },
    completionText: paragraphs('Stalemate: a draw.', 'The rule does not work for a rook pawn: there is no file beyond the a-file for your king to step round on.'),
  },
  {
    id: 'king-sixth-8',
    distinctnessNote: 'Real game: Fischer–Bisguier, US Championship 1958. Fischer reached the knight-pawn position of Example 4 and won it by going round the outside with Ka7.',
    startFen: '8/2k5/8/KP6/8/8/8/8 w - - 2 84',
    moves: ['a5a6', 'c7b8', 'a6b6', 'b8c8', 'b6a7', 'c8c7', 'b5b6', 'c7c8', 'b6b7', 'c8d7', 'b7b8q'],
    coachText: {
      1: paragraphs('A real game: Fischer against Bisguier, US Championship 1958. You are Fischer, with White.', 'This is the knight-pawn ending from Example 4. First bring your king up on the outside.', 'Play Ka6.'),
      3: paragraphs(
        'Black’s king went to b8.',
        'Step up to b6: your king reaches the sixth rank ahead of its pawn, and the rule says that wins.',
        'Play Kb6.',
      ),
      5: paragraphs('Black stepped to c8. Go round the outside, away from the stalemate tricks.', 'Play Ka7.'),
      7: paragraphs('Bisguier resigned here. Push with check.', 'Play b6+.'),
      9: paragraphs(
        'Black’s king is back on c8.',
        'Push again, with check.',
        'Play b7+.',
      ),
      11: paragraphs(
        'Your king on a7 guards b8.',
        'Promote.',
        'Play b8=Q.',
      ),
    },
    visuals: {
      1: go('a5', 'a6'),
      3: go('a6', 'b6'),
      5: go('b6', 'a7', { squares: [{ square: 'b8', color: 'blue' }], note: 'Blue is the queening square your king will cover.' }),
      7: go('b5', 'b6'),
      9: go('b6', 'b7'),
      11: go('b7', 'b8'),
    },
    completionText: paragraphs('You win, as Fischer did.', 'He went round the outside of his knight pawn, so stalemate never came into it.'),
  },
].map((scene, index, all) => ({
  name: 'The Sixth-Rank Rule',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'king-sixth-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
