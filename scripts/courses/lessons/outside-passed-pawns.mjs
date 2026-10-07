// Outside Passed Pawns: the outside passer usually wins as a decoy, not by
// queening. Leave it, let the enemy king spend its moves taking it, and win
// on the other wing.
//
// Anchor: Carlsen–Navara, Biel 2018 (classical). White: Kf3, a4, g3; Black:
// Kf5, a5; White to move. g4+ is the only drawing move; Ke3 (the game) walks
// away from the g-pawn, Black's king eats it, and White wins a5 and queens
// the a-pawn. Changed variable: the passer on h3, where guarding it with the
// king draws. Practice: Burn–Rubinstein, 1912 (Kc5 only; escorting draws)
// and Rubinstein–Duras, San Sebastian 1911 (h6+ draws; Kg5 wins). Every
// claim is checked by scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'An outside passed pawn is bait: let the enemy king spend its moves taking it, and win on the other wing.';
const ANCHOR = '8/8/8/p4k2/P7/5KP1/8/8 w - - 1 64';

export const outsidePassedPawnScenes = [
  {
    id: 'outside-passer-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: pushing the outside passer with g4+ lets Black’s king take it one rank nearer the queenside, and it gets back in time.',
    startFen: ANCHOR,
    moves: ['g3g4', 'f5g5', 'f3e4', 'g5g4', 'e4d5', 'g4f5', 'd5c5', 'f5e6', 'c5b5', 'e6d7', 'b5a5', 'd7c7'],
    coachText: {
      1: paragraphs('Welcome to Outside Passed Pawns.', 'A passed pawn far from the other pawns drags the enemy king away from the rest of the board.', 'This is Carlsen against Navara, Biel 2018. You are White.', 'Your outside passer is the g-pawn. The natural idea is to push it with check. Test it.', 'Play g4+.'),
      3: paragraphs('Black’s king will take the pawn.', 'Head for the a5 pawn.', 'Play Ke4.'),
      5: paragraphs('Black took on g4.', 'Keep going.', 'Play Kd5.'),
      7: paragraphs('Black’s king is already turning back.', 'Play Kc5.'),
      9: paragraphs('Play Kb5.'),
      11: paragraphs('Take the pawn.', 'Play Kxa5.'),
    },
    visuals: {
      1: { arrows: [{ from: 'g3', to: 'g4', color: 'green' }], squares: [{ square: 'a5', color: 'red' }, { square: 'f5', color: 'yellow' }], note: 'Red is your real target. Yellow is Black’s king, right next to your g-pawn.' },
      3: { arrows: [{ from: 'f3', to: 'e4', color: 'green' }, { from: 'e4', to: 'a5', color: 'blue' }], note: 'Blue is your king’s long road to a5.' },
      5: { arrows: [{ from: 'e4', to: 'd5', color: 'green' }], squares: [{ square: 'g4', color: 'red' }], note: 'Red is Black’s king, which took the pawn on g4.' },
      7: { arrows: [{ from: 'd5', to: 'c5', color: 'green' }], squares: [{ square: 'c7', color: 'yellow' }], note: 'Yellow is c7, where Black’s king is heading.' },
      9: { arrows: [{ from: 'c5', to: 'b5', color: 'green' }], squares: [{ square: 'c7', color: 'yellow' }], note: 'Yellow is c7, where Black’s king is heading.' },
      11: { arrows: [{ from: 'b5', to: 'a5', color: 'green' }], squares: [{ square: 'c7', color: 'red' }], note: 'Red is c7: Black’s king arrives there next.' },
    },
    completionText: paragraphs('A draw.', 'You won the a5 pawn, but Black’s king reached c7 and blocks your a-pawn.', 'Pushing g4 let Black take the pawn one rank closer to the queenside, and that saved Black a move.'),
  },
  {
    id: 'outside-passer-2',
    keyMoves: [13],
    distinctnessNote: 'The fix: Ke3, Carlsen’s move. The g-pawn stays as bait; Black’s king spends its moves eating it while White wins a5 and queens the a-pawn.',
    startFen: ANCHOR,
    moves: ['f3e3', 'f5g4', 'e3d4', 'g4g3', 'd4c5', 'g3f4', 'c5b5', 'f4e5', 'b5a5', 'e5d6', 'a5b6', 'd6d7', 'b6b7', 'd7d6', 'a4a5', 'd6c5', 'a5a6', 'c5b5', 'a6a7', 'b5c5', 'a7a8q'],
    coachText: {
      1: paragraphs('Same position.', 'Leave the g-pawn where it is. It is bait: if Black’s king goes to take it, it is far from the queenside.', 'Start walking to a5 now.', 'Play Ke3.'),
      3: paragraphs('Black’s king went for the bait.', 'Keep walking.', 'Play Kd4.'),
      5: paragraphs('Black took the g-pawn on g3, far from the queenside.', 'Play Kc5.'),
      7: paragraphs('Black’s king is racing back, but it is too far away.', 'Play Kb5.'),
      9: paragraphs('Take the pawn.', 'Play Kxa5.'),
      11: paragraphs('Get your king in front of your pawn.', 'Play Kb6.'),
      13: paragraphs('Black’s king is heading for c7 and c8.', 'Take those squares away. This is the only winning move.', 'Play Kb7.'),
      15: paragraphs('Your king controls the queening path. Push.', 'Play a5.'),
      17: paragraphs('Push again.', 'Play a6.'),
      19: paragraphs('Push again.', 'Play a7.'),
      21: paragraphs('Promote.', 'Play a8=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'f3', to: 'e3', color: 'green' }, { from: 'e3', to: 'a5', color: 'blue' }], squares: [{ square: 'g3', color: 'yellow' }], note: 'Yellow is the bait. Blue is your king’s road to the real target.' },
      3: { arrows: [{ from: 'e3', to: 'd4', color: 'green' }], squares: [{ square: 'g4', color: 'red' }], note: 'Red is Black’s king, chasing the bait.' },
      5: { arrows: [{ from: 'd4', to: 'c5', color: 'green' }], squares: [{ square: 'g3', color: 'red' }], note: 'Red is Black’s king, on the far side of the board.' },
      7: { arrows: [{ from: 'c5', to: 'b5', color: 'green' }], squares: [{ square: 'a5', color: 'red' }], note: 'Red is the target.' },
      9: { arrows: [{ from: 'b5', to: 'a5', color: 'green' }], note: 'Green takes the pawn.' },
      11: { arrows: [{ from: 'a5', to: 'b6', color: 'green' }], note: 'Green puts your king in front of the pawn.' },
      13: { arrows: [{ from: 'b6', to: 'b7', color: 'green' }], squares: [{ square: 'c7', color: 'blue' }, { square: 'c8', color: 'blue' }], note: 'Blue shows the squares your king takes from Black’s king.' },
      15: { arrows: [{ from: 'a4', to: 'a5', color: 'green' }], note: 'Green advances the pawn.' },
      17: { arrows: [{ from: 'a5', to: 'a6', color: 'green' }], note: 'Green advances the pawn.' },
      19: { arrows: [{ from: 'a6', to: 'a7', color: 'green' }], note: 'Green advances the pawn.' },
      21: { arrows: [{ from: 'a7', to: 'a8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        g3g4: { text: paragraphs('You tested this already.', 'Black takes on g4 and gets back to the queenside in time.'), reply: 'f5g5' },
      },
    },
    completionText: paragraphs('You win. Navara resigned after Ke3.', 'Your g-pawn never moved. It won the game by being taken.', 'Ask: has the outside passer done its job? If the enemy king is going after it, your king should be going somewhere else.'),
  },
  {
    id: 'outside-passer-3',
    practiceEligible: true,
    distinctnessNote: 'One variable changed: the passer is on h3, one file further out. Guarding it with the king draws; walking to the queenside still wins.',
    startFen: '8/8/8/p4k2/P7/5K1P/8/8 w - - 0 1',
    moves: ['f3e3', 'f5g5', 'e3d4', 'g5h4', 'd4c5', 'h4h3', 'c5b5', 'h3g4', 'b5a5', 'g4f5', 'a5b6', 'f5e6', 'b6b7', 'e6d7', 'a4a5', 'd7d6', 'a5a6', 'd6c5', 'a6a7', 'c5b5', 'a7a8q'],
    coachText: {
      1: paragraphs('One thing changed: your passer is on h3, one file further out.', 'Guarding it with your king would only draw. Your king belongs on the queenside.', 'Play Ke3.'),
      3: paragraphs('Black’s king goes after the bait.', 'Play Kd4.'),
      5: paragraphs('Keep walking toward a5.', 'Play Kc5.'),
      7: paragraphs('Black took the h-pawn in the corner.', 'Play Kb5.'),
      9: paragraphs('Take the pawn.', 'Play Kxa5.'),
      11: paragraphs('Get in front of your pawn.', 'Play Kb6.'),
      13: paragraphs('Keep Black’s king away from c7 and c8.', 'Play Kb7.'),
      15: paragraphs('Push.', 'Play a5.'),
      17: paragraphs('Push again.', 'Play a6.'),
      19: paragraphs('Push again.', 'Play a7.'),
      21: paragraphs('Promote.', 'Play a8=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'f3', to: 'e3', color: 'green' }, { from: 'e3', to: 'a5', color: 'blue' }], squares: [{ square: 'h3', color: 'yellow' }], note: 'Yellow is the bait, even further out. Blue is your road to a5.' },
      3: { arrows: [{ from: 'e3', to: 'd4', color: 'green' }], note: 'Green heads for the queenside.' },
      5: { arrows: [{ from: 'd4', to: 'c5', color: 'green' }], squares: [{ square: 'h4', color: 'red' }], note: 'Red is Black’s king, in the far corner.' },
      7: { arrows: [{ from: 'c5', to: 'b5', color: 'green' }], squares: [{ square: 'a5', color: 'red' }], note: 'Red is the target.' },
      9: { arrows: [{ from: 'b5', to: 'a5', color: 'green' }], note: 'Green takes the pawn.' },
      11: { arrows: [{ from: 'a5', to: 'b6', color: 'green' }], note: 'Green puts your king in front of the pawn.' },
      13: { arrows: [{ from: 'b6', to: 'b7', color: 'green' }], squares: [{ square: 'c7', color: 'blue' }, { square: 'c8', color: 'blue' }], note: 'Blue shows the squares your king takes from Black’s king.' },
      15: { arrows: [{ from: 'a4', to: 'a5', color: 'green' }], note: 'Green advances the pawn.' },
      17: { arrows: [{ from: 'a5', to: 'a6', color: 'green' }], note: 'Green advances the pawn.' },
      19: { arrows: [{ from: 'a6', to: 'a7', color: 'green' }], note: 'Green advances the pawn.' },
      21: { arrows: [{ from: 'a7', to: 'a8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        f3g3: { text: paragraphs('Your king is guarding the bait instead of using it.', 'This only draws.'), reply: 'f5g5' },
      },
    },
    completionText: paragraphs('You win.', 'The further out the bait, the longer Black’s king takes to come back.', 'Never guard the bait with your king. Let it be taken.'),
  },
  {
    id: 'outside-passer-4',
    practiceEligible: true,
    keyMoves: [1, 25],
    learnerSide: 'black',
    distinctnessNote: 'Real game: Burn–Rubinstein, 1912. Escorting the a-pawn draws; Kc5 heads for the centre, the a-pawn drags White’s king away, and Black wins d5 and g5.',
    startFen: '8/8/p5p1/3P2P1/1k6/3K4/8/8 b - - 0 55',
    moves: ['b4c5', 'd3e4', 'c5d6', 'e4d4', 'a6a5', 'd4c4', 'a5a4', 'c4b4', 'd6d5', 'b4a4', 'd5e5', 'a4b4', 'e5f5', 'b4c4', 'f5g5', 'c4d3', 'g5f4', 'd3e2', 'f4g3', 'e2f1', 'g3h2', 'f1f2', 'g6g5', 'f2f3', 'h2h3', 'f3f2', 'g5g4', 'f2f1', 'h3h2', 'f1f2', 'g4g3', 'f2f3', 'g3g2', 'f3f2', 'g2g1q'],
    coachText: {
      1: paragraphs('A real game: Burn against Rubinstein, 1912. You are Black.', 'Your outside passer is the a6 pawn. Escorting it with your king only draws.', 'Send your king toward the centre instead, where White’s pawns are. This is the only winning move.', 'Play Kc5.'),
      3: paragraphs('Your king attacks d5 and keeps an eye on it.', 'Play Kd6.'),
      5: paragraphs('Now use the a-pawn as bait.', 'Play a5.'),
      7: paragraphs('White’s king has to chase it.', 'Play a4.'),
      9: paragraphs('White’s king went after the a-pawn, so take d5.', 'Play Kxd5.'),
      11: paragraphs('Now go for the g5 pawn.', 'Play Ke5.'),
      13: paragraphs('Keep going.', 'Play Kf5.'),
      15: paragraphs('Take it.', 'Play Kxg5.'),
      17: paragraphs('Now escort your own g-pawn. Your king goes first.', 'Play Kf4.'),
      19: paragraphs('Keep leading the way.', 'Play Kg3.'),
      21: paragraphs('Clear the path for your pawn.', 'Play Kh2.'),
      23: paragraphs('Your king controls the queening path. Push.', 'Play g5.'),
      25: paragraphs('Pushing g4 with check now would only draw.', 'Step up first, so your king supports the pawn. This is the only winning move.', 'Play Kh3.'),
      27: paragraphs('Now push.', 'Play g4.'),
      29: paragraphs('Your king goes back to guard g1.', 'Play Kh2.'),
      31: paragraphs('Push, with check.', 'Play g3+.'),
      33: paragraphs('Push again.', 'Play g2.'),
      35: paragraphs('Promote, with check.', 'Play g1=Q+.'),
    },
    visuals: {
      1: { arrows: [{ from: 'b4', to: 'c5', color: 'green' }], squares: [{ square: 'd5', color: 'red' }, { square: 'a6', color: 'yellow' }], note: 'Yellow is your bait. Red is a target in the centre.' },
      3: { arrows: [{ from: 'c5', to: 'd6', color: 'green' }], squares: [{ square: 'd5', color: 'red' }], note: 'Red is the d5 pawn.' },
      5: { arrows: [{ from: 'a6', to: 'a5', color: 'green' }], note: 'Green pushes the bait.' },
      7: { arrows: [{ from: 'a5', to: 'a4', color: 'green' }], squares: [{ square: 'c4', color: 'red' }], note: 'Red is White’s king, being dragged away.' },
      9: { arrows: [{ from: 'd6', to: 'd5', color: 'green' }], note: 'Green takes the pawn.' },
      11: { arrows: [{ from: 'd5', to: 'e5', color: 'green' }, { from: 'e5', to: 'g5', color: 'blue' }], note: 'Blue is your road to g5.' },
      13: { arrows: [{ from: 'e5', to: 'f5', color: 'green' }], squares: [{ square: 'g5', color: 'red' }], note: 'Red is the next target.' },
      15: { arrows: [{ from: 'f5', to: 'g5', color: 'green' }], note: 'Green takes the pawn.' },
      17: { arrows: [{ from: 'g5', to: 'f4', color: 'green' }], squares: [{ square: 'g6', color: 'blue' }], note: 'Blue is your pawn, which will queen.' },
      19: { arrows: [{ from: 'f4', to: 'g3', color: 'green' }], note: 'Green leads the way.' },
      21: { arrows: [{ from: 'g3', to: 'h2', color: 'green' }], squares: [{ square: 'g1', color: 'blue' }], note: 'Blue is the queening square your king covers.' },
      23: { arrows: [{ from: 'g6', to: 'g5', color: 'green' }], note: 'Green advances the pawn.' },
      25: { arrows: [{ from: 'h2', to: 'h3', color: 'green' }], squares: [{ square: 'g4', color: 'blue' }], note: 'Blue is g4, which your king will support.' },
      27: { arrows: [{ from: 'g5', to: 'g4', color: 'green' }], note: 'Green advances the pawn.' },
      29: { arrows: [{ from: 'h3', to: 'h2', color: 'green' }], squares: [{ square: 'g1', color: 'blue' }], note: 'Blue is the queening square your king covers.' },
      31: { arrows: [{ from: 'g4', to: 'g3', color: 'green' }], note: 'Green advances the pawn.' },
      33: { arrows: [{ from: 'g3', to: 'g2', color: 'green' }], note: 'Green advances the pawn.' },
      35: { arrows: [{ from: 'g2', to: 'g1', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        b4b5: { text: paragraphs('Escorting the a-pawn only draws.', 'Your king is needed in the centre.'), reply: 'd3d4' },
        b4a5: { text: paragraphs('Escorting the a-pawn only draws.', 'Your king is needed in the centre.'), reply: 'd3d4' },
      },
    },
    completionText: paragraphs('You win, as Rubinstein did.', 'The a-pawn pulled White’s king to a4, and your king took d5 and g5 while it was away.', 'The pawn that queened was not the outside passer.'),
  },
  {
    id: 'outside-passer-5',
    practiceEligible: true,
    distinctnessNote: 'Real game: Rubinstein–Duras, San Sebastian 1911. h6+ throws the bait away; the king walks to a6 while Black’s king takes the h-pawn.',
    startFen: '8/6k1/p7/P6P/6K1/8/8/8 w - - 1 71',
    moves: ['g4g5', 'g7h7', 'g5f6', 'h7h6', 'f6e6', 'h6h5', 'e6d6', 'h5g5', 'd6c6', 'g5f5', 'c6b6', 'f5e6', 'b6a6', 'e6d7', 'a6b7', 'd7d6', 'a5a6', 'd6c5', 'a6a7', 'c5b5', 'a7a8q'],
    coachText: {
      1: paragraphs('A real game: Rubinstein against Duras, San Sebastian 1911. You are White.', 'Your h-pawn is the bait, and the a6 pawn is the target.', 'Pushing h6 with check would just give the pawn away.', 'Bring your king toward the queenside.', 'Play Kg5.'),
      3: paragraphs('Black’s king guards the h-pawn’s path.', 'Keep walking.', 'Play Kf6.'),
      5: paragraphs('Black’s king is going for the bait.', 'Play Ke6.'),
      7: paragraphs('Black took the h-pawn, far from the queenside.', 'Play Kd6.'),
      9: paragraphs('Play Kc6.'),
      11: paragraphs('Play Kb6.'),
      13: paragraphs('Take the pawn.', 'Play Kxa6.'),
      15: paragraphs('Get in front of your pawn.', 'Play Kb7.'),
      17: paragraphs('Push.', 'Play a6.'),
      19: paragraphs('Push again.', 'Play a7.'),
      21: paragraphs('Promote.', 'Play a8=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'g4', to: 'g5', color: 'green' }], squares: [{ square: 'h5', color: 'yellow' }, { square: 'a6', color: 'red' }], note: 'Yellow is the bait. Red is the target.' },
      3: { arrows: [{ from: 'g5', to: 'f6', color: 'green' }, { from: 'f6', to: 'a6', color: 'blue' }], note: 'Blue is your road to a6.' },
      5: { arrows: [{ from: 'f6', to: 'e6', color: 'green' }], squares: [{ square: 'h6', color: 'red' }], note: 'Red is Black’s king, near the bait.' },
      7: { arrows: [{ from: 'e6', to: 'd6', color: 'green' }], squares: [{ square: 'h5', color: 'red' }], note: 'Red is Black’s king, on the edge of the board.' },
      9: { arrows: [{ from: 'd6', to: 'c6', color: 'green' }], note: 'Green heads for a6.' },
      11: { arrows: [{ from: 'c6', to: 'b6', color: 'green' }], squares: [{ square: 'a6', color: 'red' }], note: 'Red is the target.' },
      13: { arrows: [{ from: 'b6', to: 'a6', color: 'green' }], note: 'Green takes the pawn.' },
      15: { arrows: [{ from: 'a6', to: 'b7', color: 'green' }], squares: [{ square: 'a8', color: 'blue' }], note: 'Blue is the queening square your king covers.' },
      17: { arrows: [{ from: 'a5', to: 'a6', color: 'green' }], note: 'Green advances the pawn.' },
      19: { arrows: [{ from: 'a6', to: 'a7', color: 'green' }], note: 'Green advances the pawn.' },
      21: { arrows: [{ from: 'a7', to: 'a8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        h5h6: { text: paragraphs('Black’s king takes the pawn, and the bait is gone for nothing.', 'This only draws.'), reply: 'g7h6' },
      },
    },
    completionText: paragraphs('You win. Duras resigned when Rubinstein played Kf6.', 'The h-pawn kept Black’s king busy on the kingside while your king took a6.'),
  },
].map((scene, index, all) => ({
  name: 'Outside Passed Pawns',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'outside-passer-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
