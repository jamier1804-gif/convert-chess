// Pawn Endgame Draws: a drawing resource has a deadline. Find the one active
// move that changes the ending before passive defence lets the opponent shut
// it down.
//
// Anchor: Carlsen–Giri, Tata Steel 2012 (classical). Black: Kf6, h6; White:
// Ke3, f5, g4; Black to move. Only ...h5 and ...Ke5 draw. ...h5 trades the
// g-pawn while f5 is still unprotected. Changed variable: White's king on e4
// guards f5, and ...h5 loses. Transfer: Caruana–Carlsen, Norway Chess 2025,
// where every White king move loses and a4 draws. Every claim is checked by
// scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Find the one active move that changes the ending, and play it before passive defence lets your opponent shut it down.';
const ANCHOR = '8/8/5k1p/5P2/6P1/4K3/8/8 b - - 0 60';

export const pawnEndgameDrawsScenes = [
  {
    id: 'pawn-draws-1',
    sceneRole: 'experiment',
    learnerSide: 'black',
    distinctnessNote: 'Experiment: the passive ...Kf7 lets White’s king reach f4 and guard f5, and the f-pawn promotes.',
    startFen: ANCHOR,
    moves: ['f6f7', 'e3e4', 'f7f6', 'e4f4', 'f6e7', 'f4e5', 'e7f7', 'f5f6', 'f7e8', 'e5e6', 'e8f8', 'f6f7', 'f8g7', 'e6e7', 'g7g6', 'f7f8q'],
    coachText: {
      1: paragraphs('Welcome to Pawn Endgame Draws.', 'Here you learn to find the one active move that saves a pawn ending.', 'This is Carlsen against Giri, Tata Steel 2012. You are Black, a pawn down.', 'The natural defence is to keep your king close to White’s pawns. Test it.', 'Play Kf7.'),
      3: paragraphs('White’s king is heading for the f5 pawn.', 'Go back to f6 to block it.', 'Play Kf6.'),
      5: paragraphs('White’s king now guards f5.', 'Your pawn push to h5 no longer helps: after White takes on h5, you cannot take f5.', 'You have to give way.', 'Play Ke7.'),
      7: paragraphs('White’s king has reached e5, next to the pawn.', 'Play Kf7.'),
      9: paragraphs('White pushed to f6 with the king’s support.', 'Play Ke8.'),
      11: paragraphs('Stay in front of the pawn as long as you can.', 'Play Kf8.'),
      13: paragraphs('The pawn is on f7, protected by the king on e6.', 'Play Kg7.'),
      15: paragraphs('White’s king covers f8. The pawn is about to promote.', 'Play Kg6.'),
    },
    visuals: {
      1: { arrows: [{ from: 'f6', to: 'f7', color: 'green' }], squares: [{ square: 'f5', color: 'yellow' }], note: 'Yellow is the f5 pawn, White’s winning chance.' },
      3: { arrows: [{ from: 'f7', to: 'f6', color: 'green' }, { from: 'e4', to: 'f4', color: 'red' }], note: 'Red shows where White’s king is heading.' },
      5: { arrows: [{ from: 'f6', to: 'e7', color: 'green' }], squares: [{ square: 'f4', color: 'red' }, { square: 'f5', color: 'red' }], note: 'Red is White’s king and the pawn it now protects.' },
      7: { arrows: [{ from: 'e7', to: 'f7', color: 'green' }], squares: [{ square: 'e5', color: 'red' }], note: 'Red is White’s king beside the pawn.' },
      9: { arrows: [{ from: 'f7', to: 'e8', color: 'green' }], squares: [{ square: 'f6', color: 'red' }], note: 'Red is the advancing pawn.' },
      11: { arrows: [{ from: 'e8', to: 'f8', color: 'green' }], squares: [{ square: 'f7', color: 'red' }], note: 'Red is the pawn’s next square.' },
      13: { arrows: [{ from: 'f8', to: 'g7', color: 'green' }], squares: [{ square: 'f7', color: 'red' }], note: 'Red is the protected pawn.' },
      15: { arrows: [{ from: 'g7', to: 'g6', color: 'green' }], squares: [{ square: 'f8', color: 'red' }], note: 'Red is the promotion square.' },
    },
    completionText: paragraphs('White promotes and wins.', 'Waiting gave White’s king time to protect f5.', 'Once that happened, your only active idea was gone.'),
  },
  {
    id: 'pawn-draws-2',
    sceneRole: 'experiment',
    learnerSide: 'black',
    distinctnessNote: 'Experiment: grabbing the g4 pawn wins material but leaves the king behind the f-pawn, which runs.',
    startFen: ANCHOR,
    moves: ['f6g5', 'e3e4', 'g5g4', 'e4e5', 'g4g5', 'f5f6', 'g5g6', 'e5e6', 'h6h5', 'f6f7', 'g6g7', 'e6e7', 'h5h4', 'f7f8q'],
    coachText: {
      1: paragraphs('Same position.', 'Another idea: go after the g4 pawn and win your pawn back.', 'Test it.', 'Play Kg5.'),
      3: paragraphs('White ignored the threat and centralised the king.', 'Take the pawn.', 'Play Kxg4.'),
      5: paragraphs('Material is level, but your king is far from the f-pawn.', 'White’s king on e5 escorts it.', 'Play Kg5.'),
      7: paragraphs('The pawn is on f6. Try to catch it from g6.', 'Play Kg6.'),
      9: paragraphs('White’s king covers f7, so you cannot stop the pawn.', 'Run with your own pawn.', 'Play h5.'),
      11: paragraphs('White’s pawn is one step from promotion.', 'Play Kg7.'),
      13: paragraphs('Your pawn is far too slow.', 'Play h4.'),
    },
    visuals: {
      1: { arrows: [{ from: 'f6', to: 'g5', color: 'green' }], squares: [{ square: 'g4', color: 'yellow' }], note: 'Yellow is the pawn you are going after.' },
      3: { arrows: [{ from: 'g5', to: 'g4', color: 'green' }, { from: 'e4', to: 'e5', color: 'red' }], note: 'Red shows White’s king stepping up beside the f-pawn.' },
      5: { arrows: [{ from: 'g4', to: 'g5', color: 'green' }, { from: 'f5', to: 'f8', color: 'red' }], note: 'Red is the f-pawn’s road to promotion.' },
      7: { arrows: [{ from: 'g5', to: 'g6', color: 'green' }], squares: [{ square: 'f6', color: 'red' }], note: 'Red is the advancing pawn.' },
      9: { arrows: [{ from: 'h6', to: 'h5', color: 'green' }], squares: [{ square: 'f7', color: 'red' }], note: 'Red is f7, covered by White’s king.' },
      11: { arrows: [{ from: 'g6', to: 'g7', color: 'green' }], squares: [{ square: 'f8', color: 'red' }], note: 'Red is the promotion square.' },
      13: { arrows: [{ from: 'h5', to: 'h4', color: 'green' }], squares: [{ square: 'f8', color: 'red' }], note: 'Red is the promotion square.' },
    },
    completionText: paragraphs('White promotes and wins.', 'You won a pawn, but the wrong one.', 'The f-pawn was White’s winning chance, and your king walked away from it.'),
  },
  {
    id: 'pawn-draws-3',
    learnerSide: 'black',
    distinctnessNote: 'The fix: ...h5, played while f5 is unprotected. After gxh5 Black takes f5, catches the h-pawn and reaches bare kings.',
    startFen: ANCHOR,
    moves: ['h6h5', 'g4h5', 'f6f5', 'h5h6', 'f5g6', 'h6h7', 'g6g7', 'e3e2', 'g7h7'],
    coachText: {
      1: paragraphs('Ask what White needs to win: a king on e4 or f4 protecting f5.', 'Right now f5 is unprotected, so this is the moment to act.', 'Push your pawn and offer a trade.', 'If White takes on h5, you take on f5.', 'Play h5.'),
      3: paragraphs('White took on h5, and f5 is still unprotected.', 'Take it.', 'Play Kxf5.'),
      5: paragraphs('Only White’s h-pawn is left, and your king is close enough to catch it.', 'Play Kg6.'),
      7: paragraphs('Step in front of the pawn.', 'Play Kg7.'),
      9: paragraphs('Take the last pawn.', 'Play Kxh7.'),
    },
    visuals: {
      1: { arrows: [{ from: 'h6', to: 'h5', color: 'green' }, { from: 'f6', to: 'f5', color: 'blue' }], squares: [{ square: 'f5', color: 'red' }, { square: 'e3', color: 'yellow' }], note: 'Red is the unprotected pawn. Blue shows the recapture you are preparing. Yellow is White’s king, one move from protecting f5.' },
      3: { arrows: [{ from: 'f6', to: 'f5', color: 'green' }], squares: [{ square: 'f5', color: 'red' }], note: 'Red is the pawn you can now take.' },
      5: { arrows: [{ from: 'f5', to: 'g6', color: 'green' }], squares: [{ square: 'h6', color: 'red' }], note: 'Red is White’s last pawn.' },
      7: { arrows: [{ from: 'g6', to: 'g7', color: 'green' }], squares: [{ square: 'h8', color: 'blue' }], note: 'Blue is the promotion square your king will cover.' },
      9: { arrows: [{ from: 'g7', to: 'h7', color: 'green' }], note: 'Green takes the last pawn.' },
    },
    refutations: {
      1: {
        f6f7: { text: paragraphs('You tested this already.', 'Waiting lets White’s king protect f5, and the f-pawn wins.'), reply: 'e3e4' },
        f6g5: { text: paragraphs('You tested this too.', 'Taking g4 leaves your king behind the f-pawn.'), reply: 'e3e4' },
      },
    },
    completionText: paragraphs('Bare kings: a draw.', 'This is how Giri saved the game against Carlsen.', 'You did not hold everything. You found the one moment when a pawn trade removed White’s winning pawn.', 'Before you defend passively, ask: what does my opponent need, and can I act before they get it?'),
  },
  {
    id: 'pawn-draws-4',
    learnerSide: 'black',
    distinctnessNote: 'One variable changed: White’s king already stands on e4 and guards f5, so ...h5 comes too late and loses.',
    startFen: '8/8/5k1p/5P2/4K1P1/8/8/8 b - - 0 1',
    moves: ['h6h5', 'g4h5', 'f6g5', 'e4e5', 'g5h5', 'f5f6', 'h5g6', 'e5e6', 'g6g5', 'f6f7', 'g5g4', 'f7f8q'],
    coachText: {
      1: paragraphs('One thing changed: White’s king is on e4 instead of e3.', 'It already protects f5.', 'Try the same pawn trade and see what happens.', 'Play h5.'),
      3: paragraphs('White took on h5, but f5 is protected, so you cannot take it.', 'Go after the h-pawn instead.', 'Play Kg5.'),
      5: paragraphs('White’s king stepped up beside the f-pawn.', 'Take the h-pawn.', 'Play Kxh5.'),
      7: paragraphs('The f-pawn is running, with the king behind it.', 'Play Kg6.'),
      9: paragraphs('White’s king covers f7, and you cannot reach the pawn.', 'Play Kg5.'),
      11: paragraphs('The pawn promotes next move.', 'Play Kg4.'),
    },
    visuals: {
      1: { arrows: [{ from: 'h6', to: 'h5', color: 'green' }], squares: [{ square: 'e4', color: 'red' }, { square: 'f5', color: 'red' }], note: 'Red is White’s king and the pawn it already protects.' },
      3: { arrows: [{ from: 'f6', to: 'g5', color: 'green' }], squares: [{ square: 'f5', color: 'red' }], note: 'Red is f5, protected by White’s king.' },
      5: { arrows: [{ from: 'g5', to: 'h5', color: 'green' }, { from: 'f5', to: 'f8', color: 'red' }], note: 'Red is the f-pawn’s road to promotion.' },
      7: { arrows: [{ from: 'h5', to: 'g6', color: 'green' }], squares: [{ square: 'f6', color: 'red' }], note: 'Red is the advancing pawn.' },
      9: { arrows: [{ from: 'g6', to: 'g5', color: 'green' }], squares: [{ square: 'f7', color: 'red' }], note: 'Red is f7, covered by White’s king.' },
      11: { arrows: [{ from: 'g5', to: 'g4', color: 'green' }], squares: [{ square: 'f8', color: 'red' }], note: 'Red is the promotion square.' },
    },
    completionText: paragraphs('White promotes and wins.', 'Same move, one square different, different result.', 'h5 only worked while f5 was unprotected. A drawing resource has a deadline.'),
  },
  {
    id: 'pawn-draws-5',
    practiceEligible: true,
    learnerSide: 'white',
    distinctnessNote: 'Real game: Caruana–Carlsen, Norway Chess 2025. Every king move loses; a4 turns the a-pawn into a decoy and reaches bare kings.',
    startFen: '8/8/8/8/1pk5/Pp6/1K6/8 w - - 0 63',
    moves: ['a3a4', 'c4d5', 'b2b3', 'd5c5', 'a4a5', 'c5b5', 'a5a6', 'b5a6', 'b3b4'],
    coachText: {
      1: paragraphs('A new position: Caruana against Carlsen, Norway Chess 2025. You are White, a pawn down.', 'Ask what Black wants: to take on a3 and get two connected pawns.', 'If your king just waits, that happens.', 'Push your pawn past b4 before Black can take it.', 'Play a4.'),
      3: paragraphs('Black’s king stepped back, and b3 is undefended.', 'Take it.', 'Play Kxb3.'),
      5: paragraphs('Black’s king came over to protect b4.', 'Use your a-pawn as a decoy.', 'Play a5.'),
      7: paragraphs('Keep going. If Black takes the a-pawn, your king takes b4.', 'Play a6.'),
      9: paragraphs('Black took the a-pawn, so take the last pawn.', 'Play Kxb4.'),
    },
    visuals: {
      1: { arrows: [{ from: 'a3', to: 'a4', color: 'green' }], squares: [{ square: 'b3', color: 'yellow' }, { square: 'a3', color: 'red' }], note: 'Red is the pawn Black wants to take. Yellow is the pawn your king can win.' },
      3: { arrows: [{ from: 'b2', to: 'b3', color: 'green' }], squares: [{ square: 'b3', color: 'red' }], note: 'Red is the undefended pawn.' },
      5: { arrows: [{ from: 'a4', to: 'a5', color: 'green' }], squares: [{ square: 'b4', color: 'yellow' }], note: 'Yellow is the pawn your king is waiting to take.' },
      7: { arrows: [{ from: 'a5', to: 'a6', color: 'green' }], squares: [{ square: 'b4', color: 'yellow' }], note: 'Yellow is b4, which Black’s king has to leave to take your pawn.' },
      9: { arrows: [{ from: 'b3', to: 'b4', color: 'green' }], note: 'Green takes the last pawn.' },
    },
    refutations: {
      1: {
        b2b1: { text: paragraphs('Black takes on a3 and gets two connected passed pawns.', 'Act with the pawn before it is taken.'), reply: 'b4a3' },
        b2c1: { text: paragraphs('Black takes on a3 and gets two connected passed pawns.', 'Act with the pawn before it is taken.'), reply: 'b4a3' },
        b2a1: { text: paragraphs('Black takes on a3 and gets two connected passed pawns.', 'Act with the pawn before it is taken.'), reply: 'b4a3' },
      },
    },
    completionText: paragraphs('Bare kings: a draw. Caruana played exactly this.', 'Waiting with the king lost. The pawn move changed the ending before Black could take on a3.', 'Find what your opponent needs, and act before they get it.'),
  },
].map((scene, index, all) => ({
  name: 'Pawn Endgame Draws',
  techniqueSummary: SUMMARY,
  sequenceId: 'pawn-draws-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
