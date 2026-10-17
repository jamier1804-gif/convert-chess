// Passive Defence: the defending rook waits on the back rank, and the result
// depends on the pawn's file. Against an a-pawn a rook sacrifice gives
// stalemate; against a b-pawn the rook checks along the sixth rank; a c-pawn
// shields the king from those checks and the attacker wins the rook. A second
// pawn wins, but only if the first one is not pushed too early.
//
// Follows a video lesson, as supplied by the course author. Two readings were
// corrected with the tablebase: in the rook-checks-first line, b7 does not
// just allow a check, it loses; and with the extra pawn behind, the start is
// a win that the early b7 throws away into stalemate. Scenes 1 and 7 start one
// move in, because a scene opens with the learner's move. Every claim is
// checked by scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');
const keepsNote = (san, result, testSan) => paragraphs(`${san} is a good move: it keeps the ${result}.`, `This example tests ${testSan}, so play that and see what goes wrong. Play ${testSan}.`);

const SUMMARY = 'With a passive rook on the back rank, the pawn’s file decides: a- and b-pawns leave the defender stalemate and sixth-rank checks; a c-pawn shields the king.';
const B_PAWN = '1k4r1/7R/KP6/8/8/8/8/8 w - - 0 1';
const go = (from, to, extra = {}) => ({ arrows: [{ from, to, color: 'green' }], ...extra });

export const rookPassiveDefenceScenes = [
  {
    id: 'rook-passive-1',
    learnerSide: 'black',
    distinctnessNote: 'The a-pawn: Black’s rook waits on g8. After a7+ Ka8 Ka6, Rg6+ offers the rook, and Rxg6 is stalemate.',
    startFen: '1k4r1/P7/1K5R/8/8/8/8/8 b - - 0 1',
    moves: ['b8a8', 'b6a6', 'g8g6', 'h6g6'],
    coachText: {
      1: paragraphs('Welcome to Rook Endgames: Passive Rook Defence.', 'Normally a defending rook should be active, checking the enemy king.', 'In passive defence your rook stays on the back rank instead, because if it left, you would be mated.', 'That sounds bad, but sometimes it is good enough, and the pawn’s file decides when.', 'You are Black, against a rook pawn, and White just pushed it with check.', 'Go into the corner.', 'Play Ka8.'),
      3: paragraphs('White’s king came up to a6, and your king has no moves left.', 'Use that: offer your rook with check.', 'If White takes it, you have no legal move and are not in check: stalemate.', 'Play Rg6+.'),
    },
    visuals: {
      1: go('b8', 'a8'),
      3: go('g8', 'g6', { squares: [{ square: 'b7', color: 'yellow' }, { square: 'b8', color: 'yellow' }], note: 'Yellow shows your king’s only squares, both covered.' }),
    },
    completionText: paragraphs('Stalemate: a draw.', 'With a rook pawn, the corner takes away the attacker’s space, and White has no useful way forward.', 'The edge of the board did the defending.'),
  },
  {
    id: 'rook-passive-2',
    learnerSide: 'black',
    distinctnessNote: 'The b-pawn: once it moves to b7, b6 is empty and Black’s rook checks along the sixth rank with Rg6+.',
    startFen: '1k4r1/1P5R/K7/8/8/8/8/8 b - - 0 1',
    moves: ['g8g6', 'a6b5'],
    coachText: {
      1: paragraphs('A new position: now it is a knight pawn, on the b-file.', 'Passive defence is still good enough here.', 'White just pushed the pawn to b7, which looks dangerous.', 'But it left b6 empty, so the sixth rank is open.', 'Check along it, and White’s king is cut off from the pawn.', 'Play Rg6+.'),
    },
    visuals: {
      1: go('g8', 'g6', { squares: [{ square: 'b6', color: 'yellow' }], note: 'Yellow is b6, the square the pawn left empty.' }),
    },
    completionText: paragraphs('A draw.', 'Your rook can stay on the sixth rank, or go behind the king and keep checking from there.', 'Against a knight pawn, White should take the draw instead of pushing too hard.'),
  },
  {
    id: 'rook-passive-3',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: White checks first with Rb7+ and Ra7+, then pushes b7. Rg6+ drives the king off a6 and Black takes the rook on a7: White loses.',
    startFen: B_PAWN,
    moves: ['h7b7', 'b8a8', 'b7a7', 'a8b8', 'b6b7', 'g8g6'],
    betterMoves: {
      5: {
        a6a5: keepsNote('Ka5', 'draw', 'b7'),
        a6b5: keepsNote('Kb5', 'draw', 'b7'),
        a7b7: keepsNote('Rb7+', 'draw', 'b7'),
        a7c7: keepsNote('Rc7', 'draw', 'b7'),
        a7d7: keepsNote('Rd7', 'draw', 'b7'),
        a7e7: keepsNote('Re7', 'draw', 'b7'),
        a7f7: keepsNote('Rf7', 'draw', 'b7'),
        a7h7: keepsNote('Rh7', 'draw', 'b7'),
      },
    },
    coachText: {
      1: paragraphs('Same knight pawn, but now you are White, trying to win.', 'Try improving with rook checks before pushing.', 'Play Rb7+.'),
      3: paragraphs('Check again, from the a-file.', 'Play Ra7+.'),
      5: paragraphs('Now push the pawn.', 'Play b7.'),
    },
    visuals: {
      1: go('h7', 'b7'),
      3: go('b7', 'a7'),
      5: go('b6', 'b7', { arrows: [{ from: 'b6', to: 'b7', color: 'green' }, { from: 'g8', to: 'g6', color: 'red' }], note: 'Red shows the check this allows.' }),
    },
    completionText: paragraphs('You lose.', 'The check on the sixth rank drives your king off a6, and then Black’s king takes your rook on a7.', 'Pushing too hard for the win lost the game.'),
  },
  {
    id: 'rook-passive-4',
    distinctnessNote: 'The c-pawn: with the pawn on c6, White’s king on b6 is shielded from sixth-rank checks. Rook checks and c7+ drive Black’s king away, and Rxg8 wins the rook.',
    startFen: '1k4r1/7R/1KP5/8/8/8/8/8 w - - 0 1',
    moves: ['h7b7', 'b8a8', 'b7a7', 'a8b8', 'c6c7', 'b8c8', 'a7a8', 'c8d7', 'a8g8'],
    coachText: {
      1: paragraphs('A new position: now it is a bishop pawn, on the c-file.', 'That makes a big difference.', 'Your pawn on c6 shields your king from checks along the sixth rank.', 'And there is now an extra file on the outside, the a-file, for your rook to check from.', 'With Black’s king on b8, start with a check.', 'If your rook goes straight to the a-file, Black’s rook comes to the sixth rank, and your pawn cannot move without exposing your king.', 'Play Rb7+.'),
      3: paragraphs('Swing to the outside file.', 'Play Ra7+.'),
      5: paragraphs('Push with check, so Black has no time for counterplay.', 'Play c7+.'),
      7: paragraphs('Black’s king had to go to c8.', 'Check from the back rank: the king must leave it, and Black’s rook on g8 is left alone.', 'Play Ra8+.'),
      9: paragraphs('Black’s king left the back rank, and its rook has no defender.', 'Play Rxg8.'),
    },
    visuals: {
      1: go('h7', 'b7'),
      3: go('b7', 'a7'),
      5: go('c6', 'c7'),
      7: go('a7', 'a8', { arrows: [{ from: 'a7', to: 'a8', color: 'green' }, { from: 'a8', to: 'g8', color: 'red' }], note: 'Red shows the rook you are going to win.' }),
      9: go('a8', 'g8'),
    },
    completionText: paragraphs('You win the rook.', 'With a c-pawn, the spare file on the outside gave your rook room for checks and mate threats, and the waiting rook could not handle them.', 'The same goes for centre pawns, so there the defender must get active much earlier.'),
  },
  {
    id: 'rook-passive-5',
    distinctnessNote: 'The c-pawn again, with White’s rook on f7 and Black’s king on c8: Ra7, c7+, Ra8+ and Rxg8 win the rook the same way.',
    startFen: '2k3r1/5R2/1KP5/8/8/8/8/8 w - - 0 1',
    moves: ['f7a7', 'c8b8', 'c6c7', 'b8c8', 'a7a8', 'c8d7', 'a8g8'],
    coachText: {
      1: paragraphs('A new position: the same bishop pawn, with Black’s king on c8 and your rook on f7.', 'The move order depends on where Black’s king stands.', 'Here no check is needed: go straight to the outside file.', 'Play Ra7.'),
      3: paragraphs('Black’s king went back to b8.', 'Push with check.', 'Play c7+.'),
      5: paragraphs('Check from the back rank.', 'Play Ra8+.'),
      7: paragraphs('Black’s rook has no defender.', 'Play Rxg8.'),
    },
    visuals: {
      1: go('f7', 'a7'),
      3: go('c6', 'c7'),
      5: go('a7', 'a8', { arrows: [{ from: 'a7', to: 'a8', color: 'green' }, { from: 'a8', to: 'g8', color: 'red' }], note: 'Red shows the rook you are going to win.' }),
      7: go('a8', 'g8'),
    },
    completionText: paragraphs('You win the rook.', 'Different start, same pattern: the extra outside file decides.', 'Against a bishop pawn, passive defence fails.'),
  },
  {
    id: 'rook-passive-6',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: with a second b-pawn, White is winning, but pushing b7 too early lets Black check, sacrifice the rook on b6, and Kxb6 is stalemate.',
    startFen: '1k4r1/7R/KP6/8/8/8/1P6/8 w - - 0 1',
    moves: ['b2b4', 'g8f8', 'b4b5', 'f8g8', 'b6b7', 'g8g6', 'b5b6', 'g6b6', 'a6b6'],
    betterMoves: {
      5: {
        h7b7: keepsNote('Rb7+', 'win', 'b7'),
        h7d7: keepsNote('Rd7', 'win', 'b7'),
        h7e7: keepsNote('Re7', 'win', 'b7'),
        h7f7: keepsNote('Rf7', 'win', 'b7'),
        h7h1: keepsNote('Rh1', 'win', 'b7'),
        h7h2: keepsNote('Rh2', 'win', 'b7'),
        h7h3: keepsNote('Rh3', 'win', 'b7'),
        h7h4: keepsNote('Rh4', 'win', 'b7'),
        h7h5: keepsNote('Rh5', 'win', 'b7'),
        h7h6: keepsNote('Rh6', 'win', 'b7'),
      },
    },
    coachText: {
      1: paragraphs('A new position: you have a second b-pawn, and this should win.', 'The plan is to force a rook trade, so that one pawn is left to queen.', 'First bring the spare pawn up.', 'Play b4.'),
      3: paragraphs('Black’s rook just waits on the back rank.', 'Keep coming.', 'Play b5.'),
      5: paragraphs('Test pushing the front pawn now.', 'Play b7.'),
      7: paragraphs('Black checked along the sixth rank. Block with your other pawn.', 'Play b6.'),
      9: paragraphs('Black gave up the rook. Take it.', 'Play Kxb6.'),
    },
    visuals: {
      1: go('b2', 'b4'),
      3: go('b4', 'b5'),
      5: go('b6', 'b7'),
      7: go('b5', 'b6'),
      9: go('a6', 'b6'),
    },
    completionText: paragraphs('Stalemate: a draw.', 'The extra pawn should have won.', 'Pushing too early gave Black the sixth-rank check and a stalemate trick.', 'Make the defending rook leave the back rank only when you are ready.'),
  },
  {
    id: 'rook-passive-7',
    practiceEligible: true,
    distinctnessNote: 'The fix: with the extra pawn already on b5, White pushes b7, brings the rook to c6 and c8, and after the rooks come off the b5 pawn survives and queens.',
    startFen: '1k3r2/8/KP5R/1P6/8/8/8/8 w - - 1 2',
    moves: ['b6b7', 'f8g8', 'h6c6', 'g8f8', 'c6c8', 'f8c8', 'b7c8r', 'b8c8', 'a6a7', 'c8c7', 'b5b6', 'c7c6', 'a7a6', 'c6d6', 'b6b7', 'd6c7', 'a6a7', 'c7d7', 'b7b8q'],
    coachText: {
      1: paragraphs('A new position: your spare pawn is already on b5, and Black’s rook went to f8.', 'From the sixth rank, your rook keeps Black’s rook stuck on the back rank.', 'With the second pawn this close, the front pawn can go.', 'Play b7.'),
      3: paragraphs('Bring your rook round to the c-file.', 'From c6 it heads for c8, to force the rook trade.', 'Play Rc6.'),
      5: paragraphs('Offer the trade with check.', 'Play Rc8+.'),
      7: paragraphs('Black took.', 'Take back with check: whatever you promote to, Black’s king takes it.', 'Play bxc8=R+.'),
      9: paragraphs('The rooks are gone, and your b5 pawn is still here: no stalemate.', 'Guard b8.', 'Play Ka7.'),
      11: paragraphs('Push with check.', 'Play b6+.'),
      13: paragraphs(
        'Black’s king stepped to c6, attacking your pawn.',
        'Stay beside it.',
        'Play Ka6.',
      ),
      15: paragraphs(
        'Black’s king stepped back.',
        'Push: your king on a6 protects b7.',
        'Play b7.',
      ),
      17: paragraphs(
        'Black’s king attacks the pawn.',
        'From a7 your king protects it and guards b8.',
        'Play Ka7.',
      ),
      19: paragraphs(
        'Nothing can stop it.',
        'Promote.',
        'Play b8=Q.',
      ),
    },
    visuals: {
      1: go('b6', 'b7'),
      3: go('h6', 'c6'),
      5: go('c6', 'c8'),
      7: go('b7', 'c8'),
      9: go('a6', 'a7', { squares: [{ square: 'b8', color: 'blue' }], note: 'Blue is the queening square your king covers.' }),
      11: go('b5', 'b6'),
      13: go('a7', 'a6'),
      15: go('b6', 'b7'),
      17: go('a6', 'a7', { squares: [{ square: 'b8', color: 'blue' }], note: 'Blue is the queening square your king covers.' }),
      19: go('b7', 'b8'),
    },
    completionText: paragraphs('You win.', 'One pawn paid for the rook trade, and the other queened.', 'In short: waiting on the back rank holds against rook and knight pawns, but against bishop and centre pawns you must activate the rook much sooner.'),
  },
].map((scene, index, all) => ({
  name: 'Passive Rook Defence',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'rook-passive-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
