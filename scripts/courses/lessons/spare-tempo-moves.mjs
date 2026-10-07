// Spare Tempo Moves: when the kings are locked, the side with a safe pawn
// move to spare wins. Spend it only when it is needed, and only if it is
// safe: a tempo move that gives the opponent a capture is no tempo at all.
//
// Anchor: Smyslov–Keres, USSR Championship 1941 (classical). White: Kf5, f6,
// a2; Black: Kf7, b5; White to move. a3 is the only winning move (Keres
// resigned); a4 loses to bxa4; king moves only draw because Black answers
// with its own spare move b4. Changed variable: Black to move, where b4 is
// the only draw. Every claim is checked by scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'When the kings are locked, a safe spare pawn move hands the move to your opponent: keep it until you need it, and make sure it is safe.';
const ANCHOR = '8/5k2/5P2/1p3K2/8/8/P7/8 w - - 1 72';

export const spareTempoScenes = [
  {
    id: 'spare-tempo-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: a4 spends the tempo with the double step, but the pawn can be taken, and Black’s new a-pawn queens.',
    startFen: ANCHOR,
    moves: ['a2a4', 'b5a4', 'f5e5', 'a4a3', 'e5d6', 'a3a2', 'd6d7', 'a2a1q'],
    coachText: {
      1: paragraphs('Welcome to Spare Tempo Moves.', 'When the kings are locked face to face, a pawn move that hands over the turn can decide the game.', 'This is Smyslov against Keres, USSR Championship 1941. You are White.', 'If Black had to move here, its king would have to give way. So pass the move with your a-pawn. Test the double step.', 'Play a4.'),
      3: paragraphs('Black took your pawn, and now has a passed a-pawn.', 'Try to chase it.', 'Play Ke5.'),
      5: paragraphs('The a-pawn is running.', 'Play Kd6.'),
      7: paragraphs('Too late.', 'Play Kd7.'),
    },
    visuals: {
      1: { arrows: [{ from: 'a2', to: 'a4', color: 'green' }], squares: [{ square: 'b5', color: 'red' }], note: 'Red is Black’s b-pawn, which attacks a4.' },
      3: { arrows: [{ from: 'f5', to: 'e5', color: 'green' }, { from: 'a4', to: 'a1', color: 'red' }], note: 'Red is the road of Black’s new passed pawn.' },
      5: { arrows: [{ from: 'e5', to: 'd6', color: 'green' }], squares: [{ square: 'a3', color: 'red' }], note: 'Red is the passed pawn.' },
      7: { arrows: [{ from: 'd6', to: 'd7', color: 'green' }], squares: [{ square: 'a1', color: 'red' }], note: 'Red is the promotion square.' },
    },
    completionText: paragraphs('Black queens and wins.', 'Your tempo move was not safe: it walked into a capture and gave Black a passed pawn.'),
  },
  {
    id: 'spare-tempo-2',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: a king move hands the turn back to Black, who uses its own spare move b4 and reaches the queenside in time.',
    startFen: ANCHOR,
    moves: ['f5e5', 'b5b4', 'e5d4', 'f7f6', 'd4c4', 'f6e7', 'c4b4', 'e7d7'],
    coachText: {
      1: paragraphs('Same position.', 'Another idea: keep the pawn at home and make a king move instead. Test it.', 'Play Ke5.'),
      3: paragraphs('Black used its own spare move, b4.', 'Go after that pawn.', 'Play Kd4.'),
      5: paragraphs('Black took on f6 while your king was away.', 'Play Kc4.'),
      7: paragraphs('Take the b-pawn.', 'Play Kxb4.'),
    },
    visuals: {
      1: { arrows: [{ from: 'f5', to: 'e5', color: 'green' }], squares: [{ square: 'b5', color: 'yellow' }], note: 'Yellow is Black’s pawn: Black has a spare move too.' },
      3: { arrows: [{ from: 'e5', to: 'd4', color: 'green' }], squares: [{ square: 'b4', color: 'red' }], note: 'Red is the pawn you are going after.' },
      5: { arrows: [{ from: 'd4', to: 'c4', color: 'green' }], note: 'Green heads for b4.' },
      7: { arrows: [{ from: 'c4', to: 'b4', color: 'green' }], squares: [{ square: 'a8', color: 'yellow' }], note: 'Yellow is the corner Black’s king is heading for.' },
    },
    completionText: paragraphs('A draw.', 'Black’s king is heading for the a8 corner in front of your rook pawn.', 'Your king move gave the turn back to Black, and Black had a spare move of its own.'),
  },
  {
    id: 'spare-tempo-3',
    keyMoves: [1, 15, 19],
    distinctnessNote: 'The fix: a3, Smyslov’s move. It is safe and passes the move, so Black is in zugzwang; White wins b5 and queens the a-pawn.',
    startFen: ANCHOR,
    moves: ['a2a3', 'f7f8', 'f5e6', 'f8e8', 'e6d5', 'e8f7', 'd5c5', 'f7f6', 'c5b5', 'f6e6', 'b5c6', 'e6e7', 'c6b7', 'e7d7', 'a3a4', 'd7d6', 'a4a5', 'd6c5', 'a5a6', 'c5b5', 'a6a7', 'b5c5', 'a7a8q'],
    coachText: {
      1: paragraphs('Same position.', 'Pass the move with the single step: on a3 your pawn is safe from the b-pawn. This is the only winning move.', 'Play a3.'),
      3: paragraphs('Black had to give way.', 'Step in front of Black’s king.', 'Play Ke6.'),
      5: paragraphs('Now go for the b5 pawn.', 'Play Kd5.'),
      7: paragraphs('Keep going.', 'Play Kc5.'),
      9: paragraphs('Black took on f6, and you take b5.', 'Play Kxb5.'),
      11: paragraphs('Your a-pawn is a rook pawn: keep Black’s king out of the a8 corner.', 'Play Kc6.'),
      13: paragraphs('Take b8 and c8 away from Black’s king.', 'Play Kb7.'),
      15: paragraphs('Now push. This is the only winning move.', 'Play a4.'),
      17: paragraphs('Keep pushing.', 'Play a5.'),
      19: paragraphs('Push again. This is the only winning move.', 'Play a6.'),
      21: paragraphs('Push again.', 'Play a7.'),
      23: paragraphs('Promote.', 'Play a8=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'a2', to: 'a3', color: 'green' }], squares: [{ square: 'b5', color: 'yellow' }, { square: 'f7', color: 'red' }], note: 'Yellow is the b-pawn, which cannot reach a3. Red is Black’s king, which now has to move.' },
      3: { arrows: [{ from: 'f5', to: 'e6', color: 'green' }], note: 'Green steps up.' },
      5: { arrows: [{ from: 'e6', to: 'd5', color: 'green' }], squares: [{ square: 'b5', color: 'red' }], note: 'Red is the next target.' },
      7: { arrows: [{ from: 'd5', to: 'c5', color: 'green' }], squares: [{ square: 'b5', color: 'red' }], note: 'Red is the target.' },
      9: { arrows: [{ from: 'c5', to: 'b5', color: 'green' }], note: 'Green takes the pawn.' },
      11: { arrows: [{ from: 'b5', to: 'c6', color: 'green' }], squares: [{ square: 'a8', color: 'yellow' }], note: 'Yellow is the corner Black’s king must not reach.' },
      13: { arrows: [{ from: 'c6', to: 'b7', color: 'green' }], squares: [{ square: 'b8', color: 'blue' }, { square: 'c8', color: 'blue' }], note: 'Blue shows the squares your king takes from Black’s king.' },
      15: { arrows: [{ from: 'a3', to: 'a4', color: 'green' }], note: 'Green advances the pawn.' },
      17: { arrows: [{ from: 'a4', to: 'a5', color: 'green' }], note: 'Green advances the pawn.' },
      19: { arrows: [{ from: 'a5', to: 'a6', color: 'green' }], note: 'Green advances the pawn.' },
      21: { arrows: [{ from: 'a6', to: 'a7', color: 'green' }], note: 'Green advances the pawn.' },
      23: { arrows: [{ from: 'a7', to: 'a8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        a2a4: { text: paragraphs('You tested this already.', 'The pawn can be taken on a4, and Black gets a passed pawn.'), reply: 'b5a4' },
        f5e5: { text: paragraphs('You tested this too.', 'Black answers with its own spare move, b4, and draws.'), reply: 'b5b4' },
      },
    },
    completionText: paragraphs('You win. Keres resigned after a3.', 'The single step passed the move without giving Black anything to take.', 'Before you spend a tempo move, check two things: do you need it now, and is the pawn safe on its new square?'),
  },
  {
    id: 'spare-tempo-4',
    practiceEligible: true,
    keyMoves: [1],
    learnerSide: 'black',
    distinctnessNote: 'One variable changed: Black to move. Now Black has the spare move: b4 is the only draw, and every king move loses.',
    startFen: '8/5k2/5P2/1p3K2/8/8/P7/8 b - - 1 72',
    moves: ['b5b4', 'f5e4', 'f7f6', 'e4d4', 'f6e6', 'd4c4', 'e6d6', 'c4b4', 'd6c6'],
    coachText: {
      1: paragraphs('One thing changed: it is Black to move. You are Black.', 'Any king move gives way to White’s king. Use your spare pawn move instead. This is the only drawing move.', 'Play b4.'),
      3: paragraphs('White’s king went after your pawn.', 'Take f6 while it is away.', 'Play Kxf6.'),
      5: paragraphs('Now head for the queenside, toward the a8 corner.', 'Play Ke6.'),
      7: paragraphs('Keep going.', 'Play Kd6.'),
      9: paragraphs('Your king is close enough to the corner in front of the a-pawn.', 'Play Kc6.'),
    },
    visuals: {
      1: { arrows: [{ from: 'b5', to: 'b4', color: 'green' }], squares: [{ square: 'f5', color: 'red' }], note: 'Red is White’s king, which now has to move.' },
      3: { arrows: [{ from: 'f7', to: 'f6', color: 'green' }], note: 'Green takes the pawn.' },
      5: { arrows: [{ from: 'f6', to: 'e6', color: 'green' }, { from: 'e6', to: 'b7', color: 'blue' }], squares: [{ square: 'a8', color: 'yellow' }], note: 'Blue is your road. Yellow is the corner.' },
      7: { arrows: [{ from: 'e6', to: 'd6', color: 'green' }], note: 'Green heads for the corner.' },
      9: { arrows: [{ from: 'd6', to: 'c6', color: 'green' }], squares: [{ square: 'a8', color: 'yellow' }], note: 'Yellow is the corner.' },
    },
    completionText: paragraphs('A draw.', 'With the move, the spare tempo was yours, and it saved the game.', 'Count the spare moves on both sides before the kings lock.'),
  },
].map((scene, index, all) => ({
  name: 'Spare Tempo Moves',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'spare-tempo-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
