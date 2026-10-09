// The Lucena Position: the basic winning rook-and-pawn-versus-rook setup.
// White's king is in front of its seventh-rank pawn and has to step out;
// Black's rook checks from the side. Put the rook on the fourth rank first,
// walk the king toward it, and block the last check: building a bridge.
//
// Follows a video lesson, as supplied by the course author, with
// continuations to promotion found by Stockfish with tablebases. Walking the
// king out before Rd4 does not lose, it just makes no progress; Rd5?? after
// ...Ke6 does throw the win away. Every claim is checked by
// scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Lucena: rook to the fourth rank, walk the king out, block the side check with the rook, and queen the pawn.';
const LUCENA = '1K6/1P1k4/8/8/8/8/r7/4R3 w - - 0 1';
const KE6 = '8/1P6/2K1k3/8/3R4/8/8/1r6 w - - 1 6';
const go = (from, to, extra = {}) => ({ arrows: [{ from, to, color: 'green' }], ...extra });

export const rookLucenaScenes = [
  {
    id: 'rook-lucena-1',
    distinctnessNote: 'The problem: after Rd1+ Ke7, walking the king out at once lets Black’s rook check from the side again and again. White is still winning, but makes no progress.',
    startFen: LUCENA,
    moves: ['e1d1', 'd7e7', 'b8c7', 'a2c2', 'c7b6', 'c2b2', 'b6c6', 'b2c2', 'c6d5', 'c2b2', 'd5c6', 'b2c2'],
    coachText: {
      1: paragraphs('Welcome to the Lucena Position, the basic winning rook ending.', 'Your king is in front of your pawn and has to step out of the way. First cut Black’s king off with a check.', 'If it goes to c6 instead, your king just steps to c8 and the pawn is free.', 'Play Rd1+.'),
      3: paragraphs('Black’s king went the other way.', 'Try walking your king out straight away.', 'Play Kc7.'),
      5: paragraphs('Black checks from the side.', 'Play Kb6.'),
      7: paragraphs('Another check.', 'Play Kc6.'),
      9: paragraphs('And another. Try coming up the board.', 'Play Kd5.'),
      11: paragraphs('Black’s rook went behind your pawn. Go back to defend it.', 'Play Kc6.'),
    },
    visuals: {
      1: go('e1', 'd1', { squares: [{ square: 'c8', color: 'yellow' }], note: 'Yellow is c8, where your king steps if Black goes the other way.' }),
      3: go('b8', 'c7'),
      5: go('c7', 'b6'),
      7: go('b6', 'c6'),
      9: go('c6', 'd5'),
      11: go('d5', 'c6'),
    },
    completionText: paragraphs('No progress: the checks just keep coming.', 'You lost nothing, but without a shield your king can never get away. Prepare the bridge first.'),
  },
  {
    id: 'rook-lucena-2',
    distinctnessNote: 'The bridge: after Rd1+ Ke7, Rd4 puts the rook on the fourth rank first. The king walks out toward it, and Rb4 blocks the last check; if Black takes, Kxb4 and the pawn queens.',
    startFen: LUCENA,
    moves: ['e1d1', 'd7e7', 'd1d4', 'a2a1', 'b8c7', 'a1c1', 'c7b6', 'c1b1', 'b6c6', 'b1c1', 'c6b5', 'c1b1', 'd4b4', 'b1b4', 'b5b4', 'e7d6', 'b7b8q'],
    coachText: {
      1: paragraphs('Same position.', 'Cut Black’s king off first.', 'Play Rd1+.'),
      3: paragraphs('This time, prepare before your king walks out: put your rook on the fourth rank.', 'Play Rd4.'),
      5: paragraphs('Now walk the king out.', 'Play Kc7.'),
      7: paragraphs('Black checks. Head toward your rook.', 'Play Kb6.'),
      9: paragraphs('Keep coming.', 'Play Kc6.'),
      11: paragraphs('One more step toward the rook.', 'Play Kb5.'),
      13: paragraphs('Now put your rook in the way of the check: this is the bridge.', 'Play Rb4.'),
      15: paragraphs('Black traded rooks. Take back.', 'Play Kxb4.'),
      17: paragraphs('Promote.', 'Play b8=Q+.'),
    },
    visuals: {
      1: go('e1', 'd1'),
      3: go('d1', 'd4', { squares: [{ square: 'b4', color: 'yellow' }], note: 'Yellow is b4, where the bridge will go.' }),
      5: go('b8', 'c7'),
      7: go('c7', 'b6'),
      9: go('b6', 'c6'),
      11: go('c6', 'b5'),
      13: go('d4', 'b4'),
      15: go('b5', 'b4'),
      17: go('b7', 'b8'),
    },
    completionText: paragraphs('You win.', 'Rook to the fourth, walk the king out, block the check, queen the pawn.'),
  },
  {
    id: 'rook-lucena-3',
    distinctnessNote: 'If Black stops checking and puts the rook behind the pawn, White builds the bridge one rank higher: Rd5, Rc5 and Rb5.',
    startFen: LUCENA,
    moves: ['e1d1', 'd7e7', 'd1d4', 'a2a1', 'b8c7', 'a1c1', 'c7b6', 'c1b1', 'b6c6', 'b1b2', 'd4d5', 'b2c2', 'd5c5', 'c2b2', 'c5b5', 'b2c2', 'c6b6', 'e7d7', 'b7b8q'],
    coachText: {
      1: paragraphs('Same position.', 'Play Rd1+.'),
      3: paragraphs('Rook to the fourth rank.', 'Play Rd4.'),
      5: paragraphs('Walk the king out.', 'Play Kc7.'),
      7: paragraphs('Play Kb6.'),
      9: paragraphs('Play Kc6.'),
      11: paragraphs('Black stopped checking and went behind your pawn.', 'Build the bridge one rank higher instead.', 'Play Rd5.'),
      13: paragraphs('Black checked on the c-file. Block it.', 'Play Rc5.'),
      15: paragraphs('Now shield the b-file.', 'Play Rb5.'),
      17: paragraphs('Step out of the check.', 'Play Kb6.'),
      19: paragraphs('Promote.', 'Play b8=Q.'),
    },
    visuals: {
      1: go('e1', 'd1'),
      3: go('d1', 'd4'),
      5: go('b8', 'c7'),
      7: go('c7', 'b6'),
      9: go('b6', 'c6'),
      11: go('d4', 'd5', { squares: [{ square: 'b5', color: 'yellow' }], note: 'Yellow is b5, where the bridge will go.' }),
      13: go('d5', 'c5'),
      15: go('c5', 'b5'),
      17: go('c6', 'b6'),
      19: go('b7', 'b8'),
    },
    completionText: paragraphs('You win.', 'When Black stops checking, the same shelter works one rank higher.'),
  },
  {
    id: 'rook-lucena-4',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: after ...Ke6, building the fifth-rank bridge at once with Rd5 lets Black’s rook take b7: the win is gone.',
    startFen: KE6,
    moves: ['d4d5', 'b1b7'],
    coachText: {
      1: paragraphs('A new position: Black’s king has come up to e6, near your pawn.', 'Test building the bridge on the fifth rank straight away.', 'Play Rd5.'),
    },
    visuals: {
      1: go('d4', 'd5', { arrows: [{ from: 'd4', to: 'd5', color: 'green' }, { from: 'b1', to: 'b7', color: 'red' }], note: 'Red shows Black’s rook taking your pawn.' }),
    },
    completionText: paragraphs('A draw.', 'Your rook left the fourth rank, and Black’s rook took the pawn.'),
  },
  {
    id: 'rook-lucena-5',
    practiceEligible: true,
    distinctnessNote: 'The fix: check the king away with Rd6+ first. After ...Ke7, Rd5 is safe, the bridge goes up on b5, and the pawn queens.',
    startFen: KE6,
    moves: ['d4d6', 'e6e7', 'd6d5', 'b1b4', 'd5b5', 'b4c4', 'c6b6', 'c4e4', 'b7b8q'],
    coachText: {
      1: paragraphs('Same position.', 'Check the king away first, then build the bridge.', 'Play Rd6+.'),
      3: paragraphs('Now the fifth-rank bridge is safe.', 'Play Rd5.'),
      5: paragraphs('Shield the b-file.', 'Play Rb5.'),
      7: paragraphs('Step out of the check.', 'Play Kb6.'),
      9: paragraphs('Promote.', 'Play b8=Q.'),
    },
    visuals: {
      1: go('d4', 'd6'),
      3: go('d6', 'd5', { squares: [{ square: 'b5', color: 'yellow' }], note: 'Yellow is b5, where the bridge will go.' }),
      5: go('d5', 'b5'),
      7: go('c6', 'b6'),
      9: go('b7', 'b8'),
    },
    refutations: {
      1: {
        d4d5: { text: paragraphs('You tested this already.', 'Black’s rook takes your pawn.'), reply: 'b1b7' },
      },
    },
    completionText: paragraphs('You win.', 'When the defending king comes close to the pawn, check it away before you build the bridge.'),
  },
  {
    id: 'rook-lucena-6',
    distinctnessNote: 'If Black’s king comes toward the pawn instead of waiting, White keeps it cut off: Rd4, Rc4 and Rc1.',
    startFen: LUCENA,
    moves: ['e1d1', 'd7e6', 'd1d4', 'e6e5', 'd4c4', 'e5d5', 'c4c1'],
    coachText: {
      1: paragraphs('Same position.', 'Play Rd1+.'),
      3: paragraphs('Black’s king is heading for your pawn.', 'Play Rd4.'),
      5: paragraphs('It came closer. Keep it cut off on the other side.', 'Play Rc4.'),
      7: paragraphs('Keep the c-file wall.', 'Play Rc1.'),
    },
    visuals: {
      1: go('e1', 'd1'),
      3: go('d1', 'd4'),
      5: go('d4', 'c4', { squares: [{ square: 'c6', color: 'blue' }, { square: 'c7', color: 'blue' }], note: 'Blue shows squares your rook keeps Black’s king off.' }),
      7: go('c4', 'c1'),
    },
    completionText: paragraphs('Still winning.', 'Whatever the defending king does, keep it cut off, prepare a shield, walk the king out, and promote.'),
  },
].map((scene, index, all) => ({
  name: 'Lucena Position',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'rook-lucena-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
