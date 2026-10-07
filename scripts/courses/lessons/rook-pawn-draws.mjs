// Draws Against Rook Pawns: a rook pawn can never drive the defending king
// out of its corner. Race your king to the corner in front of it, not after
// other pawns.
//
// Anchor: Svidler–Carlsen, European Club Cup 2018 (classical). White: Kh5,
// a4, h4; Black: Ke5, a5; Black to move. Grabbing a4 loses; Carlsen's Kf5,
// Kf6, Kf7, Kg7 reaches the h8 corner and the game ends in stalemate.
// Changed variable: White to move, where Kg6 shuts Black out of the corner
// and Kh6 (king in front of its own rook pawn) only draws. Practice:
// Polgar–Anand, M-Tel Masters 2005, White's king races to the a-pawn's corner.
// Every claim is checked by scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'A rook pawn cannot push the defending king out of its corner: race your king to the corner in front of it.';
const ANCHOR = '8/8/8/p3k2K/P6P/8/8/8 b - - 0 50';

export const rookPawnDrawScenes = [
  {
    id: 'rook-pawn-draws-1',
    sceneRole: 'experiment',
    learnerSide: 'black',
    distinctnessNote: 'Experiment: going after the a4 pawn wins it, but the h-pawn queens.',
    startFen: ANCHOR,
    moves: ['e5d4', 'h5g6', 'd4c4', 'h4h5', 'c4b4', 'h5h6', 'b4a4', 'h6h7', 'a4b3', 'h7h8q'],
    coachText: {
      1: paragraphs('Welcome to Draws Against Rook Pawns.', 'A pawn on the a- or h-file is the hardest pawn to win with: if the defending king reaches the corner in front of it, it can never be driven out.', 'This is Svidler against Carlsen, European Club Cup 2018. You are Black.', 'The tempting idea is to win the a4 pawn. Test it.', 'Play Kd4.'),
      3: paragraphs('White’s king stepped forward to clear the way for its h-pawn.', 'Keep going for a4.', 'Play Kc4.'),
      5: paragraphs('The h-pawn is running.', 'Play Kb4.'),
      7: paragraphs('Take the pawn.', 'Play Kxa4.'),
      9: paragraphs('The h-pawn is about to queen.', 'Play Kb3.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e5', to: 'd4', color: 'green' }], squares: [{ square: 'a4', color: 'yellow' }, { square: 'h8', color: 'red' }], note: 'Yellow is the pawn you are going after. Red is the corner you are leaving behind.' },
      3: { arrows: [{ from: 'd4', to: 'c4', color: 'green' }, { from: 'h4', to: 'h8', color: 'red' }], note: 'Red is the h-pawn’s road to promotion.' },
      5: { arrows: [{ from: 'c4', to: 'b4', color: 'green' }], squares: [{ square: 'h5', color: 'red' }], note: 'Red is the h-pawn.' },
      7: { arrows: [{ from: 'b4', to: 'a4', color: 'green' }], squares: [{ square: 'h6', color: 'red' }], note: 'Red is the h-pawn, two steps from queening.' },
      9: { arrows: [{ from: 'a4', to: 'b3', color: 'green' }], squares: [{ square: 'h8', color: 'red' }], note: 'Red is the promotion square.' },
    },
    completionText: paragraphs('White queens and wins.', 'You won a pawn, but your king was on the wrong side of the board.', 'Against a rook pawn, your king belongs in the corner in front of it.'),
  },
  {
    id: 'rook-pawn-draws-2',
    keyMoves: [3, 5, 7],
    learnerSide: 'black',
    distinctnessNote: 'The fix: Carlsen’s Kf5, Kf6, Kf7, Kg7 reaches the h8 corner; White cannot drive the king out and the game ends in stalemate.',
    startFen: ANCHOR,
    moves: ['e5f5', 'h5h6', 'f5f6', 'h4h5', 'f6f7', 'h6g5', 'f7g7', 'h5h6', 'g7h7', 'g5h5', 'h7h8', 'h5g6', 'h8g8', 'h6h7', 'g8h8', 'g6h6'],
    coachText: {
      1: paragraphs('Same position.', 'Forget the a4 pawn. Race your king toward the h8 corner.', 'Play Kf5.'),
      3: paragraphs('White’s king went to h6, in front of its own pawn.', 'Keep it boxed in on the h-file. This is the only drawing move.', 'Play Kf6.'),
      5: paragraphs('White pushed the pawn.', 'Head for g7. This is the only drawing move.', 'Play Kf7.'),
      7: paragraphs('White’s king stepped out to g5.', 'Get in front of the pawn. This is the only drawing move.', 'Play Kg7.'),
      9: paragraphs('White pushed with check.', 'Stay in the corner.', 'Play Kh7.'),
      11: paragraphs('Step into the corner itself.', 'Play Kh8.'),
      13: paragraphs('Keep moving between g8 and h8.', 'Play Kg8.'),
      15: paragraphs('Back into the corner.', 'Play Kh8.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e5', to: 'f5', color: 'green' }, { from: 'f5', to: 'g7', color: 'blue' }], squares: [{ square: 'h8', color: 'yellow' }], note: 'Yellow is the corner. Blue is your road to it.' },
      3: { arrows: [{ from: 'f5', to: 'f6', color: 'green' }], squares: [{ square: 'g7', color: 'blue' }], note: 'Blue is g7, which your king will take.' },
      5: { arrows: [{ from: 'f6', to: 'f7', color: 'green' }], squares: [{ square: 'g7', color: 'blue' }, { square: 'h8', color: 'yellow' }], note: 'Blue is g7. Yellow is the corner.' },
      7: { arrows: [{ from: 'f7', to: 'g7', color: 'green' }], squares: [{ square: 'h8', color: 'yellow' }], note: 'Yellow is the corner, next to your king.' },
      9: { arrows: [{ from: 'g7', to: 'h7', color: 'green' }], note: 'Green keeps your king in front of the pawn.' },
      11: { arrows: [{ from: 'h7', to: 'h8', color: 'green' }], note: 'Green steps into the corner.' },
      13: { arrows: [{ from: 'h8', to: 'g8', color: 'green' }], note: 'Green shuffles between g8 and h8.' },
      15: { arrows: [{ from: 'g8', to: 'h8', color: 'green' }], note: 'Green steps back into the corner.' },
    },
    refutations: {
      1: {
        e5d4: { text: paragraphs('You tested this already.', 'Winning a4 lets the h-pawn queen.'), reply: 'h5g6' },
      },
    },
    completionText: paragraphs('Stalemate: a draw. This is how Carlsen held the game.', 'Your king reached the corner in front of the h-pawn, and White had no way to push it out.'),
  },
  {
    id: 'rook-pawn-draws-3',
    practiceEligible: true,
    distinctnessNote: 'One variable changed: White to move. Kg6 gets there first and shuts Black out of the corner; Kh6, in front of the pawn, only draws.',
    startFen: '8/8/8/p3k2K/P6P/8/8/8 w - - 0 50',
    moves: ['h5g6', 'e5e6', 'h4h5', 'e6e7', 'g6g7', 'e7e6', 'h5h6', 'e6f5', 'h6h7', 'f5g5', 'h7h8q'],
    coachText: {
      1: paragraphs('One thing changed: it is White to move. You are White.', 'Black’s king wants the h8 corner. Get there first and block its road.', 'Do not put your king in front of your own pawn on h6: that only draws.', 'Play Kg6.'),
      3: paragraphs('Black’s king cannot reach f7 or g7.', 'Push.', 'Play h5.'),
      5: paragraphs('Take g8 and h8 away from Black’s king.', 'Play Kg7.'),
      7: paragraphs('Push.', 'Play h6.'),
      9: paragraphs('Push again.', 'Play h7.'),
      11: paragraphs('Promote.', 'Play h8=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'h5', to: 'g6', color: 'green' }], squares: [{ square: 'f7', color: 'blue' }, { square: 'g7', color: 'blue' }, { square: 'h8', color: 'yellow' }], note: 'Blue shows the squares your king takes from Black’s king. Yellow is the corner.' },
      3: { arrows: [{ from: 'h4', to: 'h5', color: 'green' }], note: 'Green advances the pawn.' },
      5: { arrows: [{ from: 'g6', to: 'g7', color: 'green' }], squares: [{ square: 'h8', color: 'blue' }, { square: 'g8', color: 'blue' }], note: 'Blue shows the squares your king will control.' },
      7: { arrows: [{ from: 'h5', to: 'h6', color: 'green' }], note: 'Green advances the pawn.' },
      9: { arrows: [{ from: 'h6', to: 'h7', color: 'green' }], note: 'Green advances the pawn.' },
      11: { arrows: [{ from: 'h7', to: 'h8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        h5h6: { text: paragraphs('Your king is now in front of its own rook pawn.', 'Black’s king reaches f7 and g7, and it is only a draw.'), reply: 'e5f6' },
      },
    },
    completionText: paragraphs('You win.', 'With the move, your king got to the corner first and kept Black’s king out.', 'Whichever side you are, the corner in front of the rook pawn is the square that matters.'),
  },
  {
    id: 'rook-pawn-draws-4',
    practiceEligible: true,
    keyMoves: [7],
    distinctnessNote: 'Real game: Polgar–Anand, M-Tel Masters 2005. White’s king races to the a-pawn’s corner and then trades the b-pawn for it.',
    startFen: '5K2/8/8/p7/5k2/1P6/8/8 w - - 1 65',
    moves: ['f8e7', 'f4e5', 'e7d7', 'e5d5', 'd7c7', 'd5c5', 'c7b7', 'c5b4', 'b7a6', 'a5a4', 'b3a4', 'b4a4'],
    coachText: {
      1: paragraphs('A real game: Polgar against Anand, M-Tel Masters 2005. You are White, defending.', 'Black has a passed a-pawn. Your king must get to its corner, in front of it.', 'Play Ke7.'),
      3: paragraphs('Keep walking toward the queenside.', 'Play Kd7.'),
      5: paragraphs('Black’s king is walking alongside you.', 'Play Kc7.'),
      7: paragraphs('Reach the a-pawn’s path first. This is the only drawing move.', 'Play Kb7.'),
      9: paragraphs('Your king is in front of the a-pawn now.', 'Play Ka6.'),
      11: paragraphs('Trade off the last Black pawn.', 'Play bxa4.'),
    },
    visuals: {
      1: { arrows: [{ from: 'f8', to: 'e7', color: 'green' }, { from: 'e7', to: 'b7', color: 'blue' }], squares: [{ square: 'a5', color: 'red' }], note: 'Red is the a-pawn. Blue is your road to its corner.' },
      3: { arrows: [{ from: 'e7', to: 'd7', color: 'green' }], note: 'Green heads for the queenside.' },
      5: { arrows: [{ from: 'd7', to: 'c7', color: 'green' }], squares: [{ square: 'd5', color: 'red' }], note: 'Red is Black’s king, racing you.' },
      7: { arrows: [{ from: 'c7', to: 'b7', color: 'green' }], squares: [{ square: 'a6', color: 'blue' }], note: 'Blue is a6, in front of the a-pawn.' },
      9: { arrows: [{ from: 'b7', to: 'a6', color: 'green' }], squares: [{ square: 'a5', color: 'red' }], note: 'Red is the a-pawn, now blocked by your king.' },
      11: { arrows: [{ from: 'b3', to: 'a4', color: 'green' }], note: 'Green takes the last Black pawn.' },
    },
    completionText: paragraphs('Bare kings: a draw. Polgar played exactly this.', 'Her king reached the a-pawn’s corner in time, so the extra pawn was worth nothing.'),
  },
].map((scene, index, all) => ({
  name: 'Draws Against Rook Pawns',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'rook-pawn-draws-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
