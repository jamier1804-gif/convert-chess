// The Philidor Position: the basic drawing method in rook and pawn against
// rook, used to stop the attacker reaching Lucena. Put the rook on the third
// rank so the attacking king cannot cross; when the pawn steps onto that
// rank, go to the far end and check from behind.
//
// Follows a video lesson with a transcript, as supplied by the course author.
// Lines are built to the instructor's plan and checked with the tablebase:
// Rd8+? loses; Rh3 (the third-rank move from h8) draws; after ...e3, staying
// on the third rank loses and Rh8 draws. The notes' "earlier" position had
// mate in one for Black, so it is left out. Every claim is checked by
// scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');
const keepsNote = (san, result, testSan) => paragraphs(`${san} is a good move: it keeps the ${result}.`, `This example tests ${testSan}, so play that and see what goes wrong. Play ${testSan}.`);

const SUMMARY = 'Philidor: keep your rook on the third rank so the king cannot cross; when the pawn steps onto it, go to the back rank and check from behind.';
const PHILIDOR = '7R/8/8/8/3kp3/8/r7/4K3 w - - 0 1';
const TRIGGER = '8/8/8/8/3k4/4p2R/r7/4K3 w - - 0 4';
const go = (from, to, extra = {}) => ({ arrows: [{ from, to, color: 'green' }], ...extra });

export const rookPhilidorScenes = [
  {
    id: 'rook-philidor-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: the natural check Rd8+ lets Black’s king step forward to e3. Black threatens to trade rooks, its king gets in front of the pawn, and Black wins.',
    startFen: PHILIDOR,
    moves: ['h8d8', 'd4e3', 'e1f1', 'a2a1', 'f1g2', 'e3e2', 'g2g3', 'e4e3'],
    betterMoves: {
      1: {
        e1d1: keepsNote('Kd1', 'draw', 'Rd8+'),
        e1f1: keepsNote('Kf1', 'draw', 'Rd8+'),
        h8b8: keepsNote('Rb8', 'draw', 'Rd8+'),
        h8c8: keepsNote('Rc8', 'draw', 'Rd8+'),
        h8e8: keepsNote('Re8', 'draw', 'Rd8+'),
        h8g8: keepsNote('Rg8', 'draw', 'Rd8+'),
        h8h3: keepsNote('Rh3', 'draw', 'Rd8+'),
        h8h5: keepsNote('Rh5', 'draw', 'Rd8+'),
        h8h6: keepsNote('Rh6', 'draw', 'Rd8+'),
        h8h7: keepsNote('Rh7', 'draw', 'Rd8+'),
      },
    },
    coachText: {
      1: paragraphs('Welcome to Philidor: The Third-Rank Wall, the key drawing method in rook endings.', 'This time you are the defender: White is a pawn down and trying to draw.', 'Black’s king and pawn have not reached your third rank yet, and your king stands on the queening square.', 'Philidor is a defensive technique designed to stop Black reaching Lucena.', 'First, test the natural active move.', 'Play Rd8+.'),
      3: paragraphs('Black’s king stepped forward to e3, in front of its pawn.', 'Now Black threatens to bring its rook to a1 and force a rook trade, and that pawn ending wins for Black.', 'Step your king aside.', 'Play Kf1.'),
      5: paragraphs('Black checked, and your king is being driven away from the pawn.', 'Play Kg2.'),
      7: paragraphs('Black’s king is now in front of the pawn, heading for a Lucena position.', 'Play Kg3.'),
    },
    visuals: {
      1: go('h8', 'd8', { squares: [{ square: 'e3', color: 'red' }], note: 'Red is e3, where Black’s king steps after the check.' }),
      3: go('e1', 'f1', { squares: [{ square: 'a1', color: 'red' }], note: 'Red is a1, where Black’s rook comes to offer the trade.' }),
      5: go('f1', 'g2'),
      7: go('g2', 'g3', { squares: [{ square: 'e1', color: 'red' }], note: 'Red is the queening square.' }),
    },
    completionText: paragraphs('Black wins.', 'That check looked active but cut nothing off: it drove Black’s king just where it wanted to be.', 'Do not let the attacker reach Lucena.'),
  },
  {
    id: 'rook-philidor-2',
    practiceEligible: true,
    keyMoves: [9],
    distinctnessNote: 'The Philidor defence: Rh3 puts the rook on the third rank so Black’s king cannot cross. White slides along the rank while Black shuffles; after ...e3, Rh8 and checks from behind give a draw.',
    startFen: PHILIDOR,
    moves: ['h8h3', 'a2b2', 'h3g3', 'b2c2', 'g3h3', 'e4e3', 'h3h8', 'd4d3', 'h8d8', 'd3e4', 'd8e8', 'e4f3', 'e8f8', 'f3e4', 'f8e8'],
    coachText: {
      1: paragraphs('Same position.', 'The clean solution is to cut Black’s king off on your third rank.', 'With your rook on the third rank, Black’s king cannot cross it, so it can never get in front of its pawn.', 'Play Rh3.'),
      3: paragraphs('Black shuffles its rook.', 'Just slide along the third rank: the exact file does not matter, the rank does.', 'Play Rg3.'),
      5: paragraphs('Black shuffles again.', 'Stay on the third rank.', 'Play Rh3.'),
      7: paragraphs('Black finally pushed the pawn onto your third rank: this is the trigger to switch plans.', 'Staying on the third rank now loses, because Black’s king can come to d3 with mating and promotion threats.', 'But with the pawn in front of it, Black’s king has no shelter from checks from behind.', 'Go to the far end of the board.', 'Play Rh8.'),
      9: paragraphs('Black’s king went to d3, threatening mate on your back rank.', 'Check it from behind. This is the only drawing move.', 'Play Rd8+.'),
      11: paragraphs(
        'Black’s king stepped up to e4.',
        'Keep checking from behind: there is nowhere for it to hide.',
        'Play Re8+.',
      ),
      13: paragraphs('Keep checking.', 'If Black’s king walks far enough away, you can attack the pawn instead.', 'Play Rf8+.'),
      15: paragraphs('Black cannot escape the checks.', 'Play Re8+.'),
    },
    visuals: {
      1: go('h8', 'h3', { squares: [{ square: 'd3', color: 'blue' }, { square: 'f3', color: 'blue' }], note: 'Blue shows third-rank squares Black’s king cannot cross to.' }),
      3: go('h3', 'g3'),
      5: go('g3', 'h3'),
      7: go('h3', 'h8'),
      9: go('h8', 'd8'),
      11: go('d8', 'e8'),
      13: go('e8', 'f8'),
      15: go('f8', 'e8'),
    },
    refutations: {
      1: {
        h8d8: { text: paragraphs('You tested this already.', 'The check lets Black’s king step forward to e3, and Black wins.'), reply: 'd4e3' },
      },
    },
    completionText: paragraphs('A draw: Black cannot escape the checks.', 'Cut off first, check from behind later.', 'Hold the third rank against the king; once the pawn steps onto it, swing the rook away and check from behind.'),
  },
  {
    id: 'rook-philidor-3',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: after ...e3, staying on the third rank with Rg3 is too passive. Black’s king comes to d3, the pawn reaches e2, and Black wins.',
    startFen: TRIGGER,
    moves: ['h3g3', 'd4d3', 'e1f1', 'a2a1', 'f1g2', 'd3d2', 'g2f3', 'e3e2', 'g3g2', 'a1f1', 'f3e4', 'd2d1', 'g2e2', 'd1e2'],
    betterMoves: {
      1: {
        h3h5: keepsNote('Rh5', 'draw', 'Rg3'),
        h3h6: keepsNote('Rh6', 'draw', 'Rg3'),
        h3h7: keepsNote('Rh7', 'draw', 'Rg3'),
        h3h8: keepsNote('Rh8', 'draw', 'Rg3'),
      },
    },
    coachText: {
      1: paragraphs('Black has just pushed its pawn onto your third rank.', 'Test staying on the third rank anyway.', 'Play Rg3.'),
      3: paragraphs('Black’s king came to d3, and now Black threatens to check on your back rank.', 'Play Kf1.'),
      5: paragraphs(
        'Black’s rook checks on the back rank.',
        'Step out toward the kingside.',
        'Play Kg2.',
      ),
      7: paragraphs('Black’s king is supporting the pawn.', 'Play Kf3.'),
      9: paragraphs('The pawn is one step from queening.', 'Play Rg2.'),
      11: paragraphs('Black’s rook checks and covers the queening square.', 'Play Ke4.'),
      13: paragraphs('Give up the rook to stop the pawn.', 'Play Rxe2.'),
    },
    visuals: {
      1: go('h3', 'g3', { squares: [{ square: 'd3', color: 'red' }], note: 'Red is d3, where Black’s king comes next.' }),
      3: go('e1', 'f1'),
      5: go('f1', 'g2'),
      7: go('g2', 'f3'),
      9: go('g3', 'g2'),
      11: go('f3', 'e4'),
      13: go('g2', 'e2'),
    },
    completionText: paragraphs('Black wins: a rook against a bare king.', 'Once the pawn reached your third rank, staying there was too passive.'),
  },
  {
    id: 'rook-philidor-4',
    keyMoves: [3],
    distinctnessNote: 'The fix at the trigger: after ...e3, Rh8 at once, and the checks from behind draw.',
    startFen: TRIGGER,
    moves: ['h3h8', 'd4d3', 'h8d8', 'd3e4', 'd8e8', 'e4f3', 'e8f8', 'f3e4', 'f8e8'],
    coachText: {
      1: paragraphs('Same position: the pawn has just reached your third rank.', 'Switch plans now: go to the far end and get ready to check from behind.', 'Play Rh8.'),
      3: paragraphs('Black’s king went to d3.', 'Check it from behind. This is the only drawing move.', 'Play Rd8+.'),
      5: paragraphs(
        'Black’s king stepped up to e4.',
        'Keep checking from behind.',
        'Play Re8+.',
      ),
      7: paragraphs(
        'Black’s king tries the other side.',
        'Check again, from f8.',
        'Play Rf8+.',
      ),
      9: paragraphs('Black cannot escape the checks.', 'Play Re8+.'),
    },
    visuals: {
      1: go('h3', 'h8'),
      3: go('h8', 'd8'),
      5: go('d8', 'e8'),
      7: go('e8', 'f8'),
      9: go('f8', 'e8'),
    },
    refutations: {
      1: {
        h3g3: { text: paragraphs('You tested this already.', 'Black’s king comes to d3 and the pawn runs through.'), reply: 'd4d3' },
      },
    },
    completionText: paragraphs('A draw.', 'With the extra pawn you aim for the Lucena; without it, the Philidor stops you getting there.'),
  },
].map((scene, index, all) => ({
  name: 'Philidor: The Third-Rank Wall',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'rook-philidor-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
