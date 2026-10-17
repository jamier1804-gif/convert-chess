// The Lucena Position: the basic winning rook-and-pawn-versus-rook setup.
// White's king is in front of its seventh-rank pawn and has to step out;
// Black's rook checks from the side. Put the rook on the fourth rank first,
// walk the king toward it, and block the last check: building a bridge.
//
// Follows a video lesson with a transcript, as supplied by the course author,
// with continuations to promotion from the tablebase. Walking the king out
// before Rd4 does not lose, it just makes no progress; Rd5?? after ...Ke6
// does throw the win away; going straight to the fifth rank still wins, but
// only as queen against rook. Every claim is checked by
// scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');
const keepsNote = (san, result, testSan) => paragraphs(`${san} is a good move: it keeps the ${result}.`, `This example tests ${testSan}, so play that and see what goes wrong. Play ${testSan}.`);

const SUMMARY = 'Lucena: rook to the fourth rank, walk the king out, block the side check with the rook, and queen the pawn.';
const LUCENA = '1K6/1P1k4/8/8/8/8/r7/4R3 w - - 0 1';
const KE6 = '8/1P6/2K1k3/8/3R4/8/8/1r6 w - - 1 6';
const go = (from, to, extra = {}) => ({ arrows: [{ from, to, color: 'green' }], ...extra });

export const rookLucenaScenes = [
  {
    id: 'rook-lucena-1',
    distinctnessNote: 'What makes the Lucena: White’s king blocks its own seventh-rank pawn. Rd1+ drives Black’s king away; if it goes to c6, Kc8 frees the pawn and it queens.',
    startFen: LUCENA,
    moves: ['e1d1', 'd7c6', 'b8c8', 'a2b2', 'b7b8q'],
    coachText: {
      1: paragraphs(
        'Welcome to Lucena: Building the Bridge, the most important winning rook ending.',
        'You have a rook and a pawn against a rook, and your pawn is on the seventh rank with your king in front of it.',
        'As long as it is not a rook pawn, this wins by force, if you know the technique.',
        'The problem is your own king, which blocks the pawn.',
        'If it steps aside, Black’s rook checks it from the side.',
        'So first, drive Black’s king further away with a check.',
        'Play Rd1+.',
      ),
      3: paragraphs(
        'Black’s king went the wrong way, toward the queenside.',
        'Now your king can simply step out to c8, where it still guards the queening square.',
        'Black’s king is too far away to help, and the rook alone cannot stop the pawn.',
        'Play Kc8.',
      ),
      5: paragraphs(
        'Black’s rook attacks the pawn, but it is too late.',
        'Your king on c8 protects b8.',
        'Play b8=Q.',
      ),
    },
    visuals: {
      1: go('e1', 'd1', { squares: [{ square: 'c8', color: 'yellow' }], note: 'Yellow is c8, where your king wants to step out.' }),
      3: go('b8', 'c8'),
      5: go('b7', 'b8'),
    },
    completionText: paragraphs(
      'You win.',
      'If Black’s king runs to the wrong side, your king just steps out and the pawn queens.',
      'So Black’s serious defence is to keep the king close, on the e-file.',
    ),
  },
  {
    id: 'rook-lucena-2',
    distinctnessNote: 'The problem: after Rd1+ Ke7, walking the king out at once lets Black’s rook check from the side again and again. White is still winning, but makes no progress.',
    startFen: LUCENA,
    moves: ['e1d1', 'd7e7', 'b8c7', 'a2c2', 'c7b6', 'c2b2', 'b6c6', 'b2c2', 'c6d5', 'c2b2', 'd5c6', 'b2c2'],
    coachText: {
      1: paragraphs('Same position.', 'Check the king away again.', 'Play Rd1+.'),
      3: paragraphs(
        'This time Black keeps the king close, on e7: the serious defence.',
        'Your king still blocks the pawn.',
        'Test the natural idea: just walk the king out.',
        'Play Kc7.',
      ),
      5: paragraphs(
        'Black’s rook checks from the side, exactly as feared.',
        'Your king has nowhere to hide.',
        'Play Kb6.',
      ),
      7: paragraphs(
        'Another check, down the b-file this time.',
        'There is still nowhere to hide.',
        'Play Kc6.',
      ),
      9: paragraphs(
        'And another.',
        'Your king keeps zigzagging, and the rook can follow it forever.',
        'Try running up the board.',
        'Play Kd5.',
      ),
      11: paragraphs(
        'Black stopped checking and put the rook on b2.',
        'From there it attacks your pawn and covers b8, the queening square.',
        'Go back and defend the pawn.',
        'Play Kc6.',
      ),
    },
    visuals: {
      1: go('e1', 'd1'),
      3: go('b8', 'c7'),
      5: go('c7', 'b6'),
      7: go('b6', 'c6'),
      9: go('c6', 'd5'),
      11: go('d5', 'c6', { squares: [{ square: 'b8', color: 'red' }], note: 'Red is b8, which Black’s rook now covers.' }),
    },
    completionText: paragraphs(
      'No progress: the checks just start again.',
      'You still have the win, but the checks have not been dealt with.',
      'If you land in this in a game, go back to b8 and start over the right way.',
      'Your king needs a shield.',
    ),
  },
  {
    id: 'rook-lucena-3',
    distinctnessNote: 'The bridge: after Rd1+ Ke7, Rd4 puts the rook on the fourth rank first. The king walks out toward it, and Rb4 blocks the last check; if Black takes, Kxb4 and the pawn queens.',
    startFen: LUCENA,
    moves: ['e1d1', 'd7e7', 'd1d4', 'a2a1', 'b8c7', 'a1c1', 'c7b6', 'c1b1', 'b6c6', 'b1c1', 'c6b5', 'c1b1', 'd4b4', 'b1b4', 'b5b4', 'e7d6', 'b7b8q'],
    coachText: {
      1: paragraphs('Same position.', 'Cut Black’s king off first.', 'Play Rd1+.'),
      3: paragraphs(
        'Black’s king stays close, on e7.',
        'Before your king walks out, play a quiet move that seems odd at first: put your rook on the fourth rank.',
        'Soon it will become a shield against the side checks.',
        'This is called building a bridge.',
        'Play Rd4.',
      ),
      5: paragraphs(
        'Black’s rook went to the far end of the first rank, to check from a distance.',
        'Now walk your king out.',
        'Play Kc7.',
      ),
      7: paragraphs('Black starts checking.', 'Walk down the board, toward your rook.', 'Play Kb6.'),
      9: paragraphs('Another check.', 'Keep heading for the rook.', 'Play Kc6.'),
      11: paragraphs('Another check.', 'One more step brings your king just above your rook’s rank.', 'Play Kb5.'),
      13: paragraphs(
        'Black checks again on the b-file.',
        'Now the rook does its job: put it in the way of the check.',
        'This is the bridge: your rook is a shield, and your king is safe behind it.',
        'Play Rb4.',
      ),
      15: paragraphs(
        'Black traded rooks.',
        'Take back: Black’s king is too far away to catch the pawn.',
        'Play Kxb4.',
      ),
      17: paragraphs('Promote, with check.', 'Play b8=Q+.'),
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
    completionText: paragraphs(
      'You win.',
      'Rook to the fourth rank, then the king walk, then the rook blocks the final check.',
      'If Black trades, the pawn queens; if not, the checks are over.',
    ),
  },
  {
    id: 'rook-lucena-4',
    distinctnessNote: 'If Black stops checking and puts the rook behind the pawn, White builds the bridge one rank higher: Rd5, Rc5 and Rb5.',
    startFen: LUCENA,
    moves: ['e1d1', 'd7e7', 'd1d4', 'a2a1', 'b8c7', 'a1c1', 'c7b6', 'c1b1', 'b6c6', 'b1b2', 'd4d5', 'b2c2', 'd5c5', 'c2b2', 'c5b5', 'b2c2', 'c6b6', 'e7d7', 'b7b8q'],
    coachText: {
      1: paragraphs(
        'Same position.',
        'Start with the check that drives Black’s king away from the pawn.',
        'Play Rd1+.',
      ),
      3: paragraphs(
        'Black kept the king close, on e7.',
        'Rook to the fourth rank, ready to become a bridge.',
        'Play Rd4.',
      ),
      5: paragraphs(
        'Black’s rook went to the far end of the first rank.',
        'Now walk the king out.',
        'Play Kc7.',
      ),
      7: paragraphs(
        'Black checks from the c-file.',
        'Head toward your rook.',
        'Play Kb6.',
      ),
      9: paragraphs(
        'Another check, from the b-file.',
        'Keep coming.',
        'Play Kc6.',
      ),
      11: paragraphs(
        'Black stopped checking and put the rook behind your pawn.',
        'Build the bridge one rank higher instead.',
        'Your rook is heading for b5, between Black’s rook and your pawn.',
        'Play Rd5.',
      ),
      13: paragraphs('Black checks on the c-file.', 'Put your rook in the way.', 'Play Rc5.'),
      15: paragraphs(
        'Black’s rook went back behind the pawn.',
        'Now cut it off: on b5 your rook stands between Black’s rook and your pawn.',
        'Play Rb5.',
      ),
      17: paragraphs(
        'Black checks on the c-file again.',
        'Step to b6: your rook on b5 shields you from the b-file.',
        'If Black trades rooks, your king takes back and the pawn queens.',
        'Play Kb6.',
      ),
      19: paragraphs(
        'Your rook and king block the b-file, so nothing stops the pawn.',
        'Play b8=Q.',
      ),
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
    completionText: paragraphs(
      'You win.',
      'When Black stops checking, the same shield works one rank higher.',
      'The rook cuts Black’s rook off from the pawn, and whether the rooks come off or not, the pawn promotes.',
    ),
  },
  {
    id: 'rook-lucena-5',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: after ...Ke6, building the fifth-rank bridge at once with Rd5 lets Black’s rook take b7: White’s king cannot take back without losing the rook on d5.',
    startFen: KE6,
    moves: ['d4d5', 'b1b7'],
    betterMoves: {
      1: {
        c6c7: keepsNote('Kc7', 'win', 'Rd5'),
        d4a4: keepsNote('Ra4', 'win', 'Rd5'),
        d4c4: keepsNote('Rc4', 'win', 'Rd5'),
        d4d2: keepsNote('Rd2', 'win', 'Rd5'),
        d4d3: keepsNote('Rd3', 'win', 'Rd5'),
        d4d6: keepsNote('Rd6+', 'win', 'Rd5'),
        d4d8: keepsNote('Rd8', 'win', 'Rd5'),
        d4e4: keepsNote('Re4+', 'win', 'Rd5'),
        d4f4: keepsNote('Rf4', 'win', 'Rd5'),
        d4g4: keepsNote('Rg4', 'win', 'Rd5'),
        d4h4: keepsNote('Rh4', 'win', 'Rd5'),
      },
    },
    coachText: {
      1: paragraphs(
        'A new position from the same line: your king is on c6, and Black’s king came up to e6 instead of waiting.',
        'This is a clever defensive try.',
        'It looks like the moment to build the fifth-rank bridge.',
        'Test it.',
        'Play Rd5.',
      ),
    },
    visuals: {
      1: go('d4', 'd5', { arrows: [{ from: 'd4', to: 'd5', color: 'green' }, { from: 'b1', to: 'b7', color: 'red' }], note: 'Red shows Black’s rook taking your pawn.' }),
    },
    completionText: paragraphs(
      'A draw: Black’s rook took your pawn.',
      'If your king takes back on b7, Black’s king takes your rook on d5.',
      'Your king could not guard the pawn and the rook at once: it was overworked.',
    ),
  },
  {
    id: 'rook-lucena-6',
    practiceEligible: true,
    distinctnessNote: 'The fix: check the king away with Rd6+ first. After ...Ke7, Rd5 is safe, the bridge goes up on b5, and the pawn queens.',
    startFen: KE6,
    moves: ['d4d6', 'e6e7', 'd6d5', 'b1b4', 'd5b5', 'b4c4', 'c6b6', 'c4e4', 'b7b8q'],
    coachText: {
      1: paragraphs(
        'Same position.',
        'Check the king away first.',
        'Then Black’s king can no longer reach your rook when it goes up to the fifth rank.',
        'Play Rd6+.',
      ),
      3: paragraphs(
        'Black’s king stepped back to e7, too far from d5.',
        'Now the bridge on the fifth rank is safe.',
        'Play Rd5.',
      ),
      5: paragraphs(
        'Black’s rook is behind your pawn on the b-file.',
        'Put your rook between it and the pawn.',
        'Play Rb5.',
      ),
      7: paragraphs(
        'Black checks on the c-file.',
        'Step to b6: your rook on b5 shields you from the b-file.',
        'Play Kb6.',
      ),
      9: paragraphs('Black’s rook has nothing left to check with.', 'Promote.', 'Play b8=Q.'),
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
        d4d5: { text: paragraphs('You tested this already.', 'Black’s rook takes your pawn, and your king cannot take back without losing the rook.'), reply: 'b1b7' },
      },
    },
    completionText: paragraphs(
      'You win.',
      'Drive the king back with a check before you bridge on the fifth rank.',
      'When the defending king comes close, chase it away before you put your rook where it can be taken.',
    ),
  },
  {
    id: 'rook-lucena-7',
    distinctnessNote: 'Skipping the fourth-rank bridge: Rd5 at once lets Black’s king attack the rook. If White walks out anyway, Black takes the rook and White is left with queen against rook: still a win, but a hard one.',
    startFen: LUCENA,
    moves: ['e1d1', 'd7e7', 'd1d5', 'e7e6', 'b8c7', 'e6d5', 'b7b8q'],
    coachText: {
      1: paragraphs(
        'Same position.',
        'Start with the check that drives Black’s king away from the pawn.',
        'Play Rd1+.',
      ),
      3: paragraphs(
        'Black’s king stays close, on e7.',
        'The bridge normally starts on the fourth rank.',
        'Test skipping that and going straight to the fifth rank.',
        'Play Rd5.',
      ),
      5: paragraphs(
        'Black’s king attacked your rook at once.',
        'Test ignoring it and walking your king out.',
        'Play Kc7.',
      ),
      7: paragraphs(
        'Black took your rook, but nothing can stop the pawn now.',
        'Promote.',
        'Play b8=Q.',
      ),
    },
    visuals: {
      1: go('e1', 'd1'),
      3: go('d1', 'd5', { squares: [{ square: 'e6', color: 'red' }], note: 'Red is e6, where Black’s king can attack the rook.' }),
      5: go('b8', 'c7'),
      7: go('b7', 'b8'),
    },
    completionText: paragraphs(
      'You are still winning, but only with a queen against a rook.',
      'Queen against rook is a win, but a long and tricky one.',
      'The bridge on the fourth rank wins simply and by force, so prefer it.',
    ),
  },
  {
    id: 'rook-lucena-8',
    distinctnessNote: 'If Black’s king comes toward the pawn after Rd1+ Ke6, White keeps it cut off with Rd4, Rc4 and Rc1; the king cannot reach the c-file, so White’s king steps to c8 and the pawn queens.',
    startFen: LUCENA,
    moves: ['e1d1', 'd7e6', 'd1d4', 'e6e5', 'd4c4', 'e5d5', 'c4c1', 'd5d6', 'b8c8', 'a2b2', 'b7b8q'],
    coachText: {
      1: paragraphs(
        'Same position.',
        'Start with the check that drives Black’s king away from the pawn.',
        'Play Rd1+.',
      ),
      3: paragraphs(
        'Black’s king went to e6, heading for your pawn rather than waiting.',
        'Build the bridge in the same way.',
        'Play Rd4.',
      ),
      5: paragraphs(
        'Black’s king attacks your rook.',
        'Move it one file over: on the c-file it still keeps Black’s king away from your pawn.',
        'Play Rc4.',
      ),
      7: paragraphs(
        'Black’s king attacks the rook again.',
        'Drop back down the file: the wall stays up.',
        'Play Rc1.',
      ),
      9: paragraphs(
        'Black’s king came to d6, but it cannot cross the c-file.',
        'That leaves c7 and c8 free for your king.',
        'Step out of the pawn’s way.',
        'Play Kc8.',
      ),
      11: paragraphs(
        'Black’s rook attacks the pawn, but your king guards the queening square.',
        'Promote, with check.',
        'Play b8=Q+.',
      ),
    },
    visuals: {
      1: go('e1', 'd1'),
      3: go('d1', 'd4'),
      5: go('d4', 'c4', { squares: [{ square: 'c6', color: 'blue' }, { square: 'c7', color: 'blue' }], note: 'Blue shows squares your rook keeps Black’s king off.' }),
      7: go('c4', 'c1'),
      9: go('b8', 'c8', { squares: [{ square: 'c7', color: 'blue' }], note: 'Blue is c7, which Black’s king cannot reach.' }),
      11: go('b7', 'b8'),
    },
    completionText: paragraphs(
      'You win.',
      'Where the rook builds the bridge can change; what it does stays the same.',
      'Once you reach the Lucena the win is certain, which is why the defender must keep you out of it.',
      'The next lesson shows how: the Philidor defence.',
    ),
  },
].map((scene, index, all) => ({
  name: 'Lucena: Building the Bridge',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'rook-lucena-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
