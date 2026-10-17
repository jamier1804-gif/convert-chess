// Creating a Passed Pawn: one investigation of a pawn majority, built on the
// Distant Opposition model. Scenes 1-3 share one anchor position: two failed
// experiments, then the fix played as one continuous line. Scene 4 changes
// one variable, Scene 5 is a transfer, Scene 6 a practical ending.
//
// Every claim here is checked by scripts/courses/lib/verifyLesson.mjs at
// build time. The positions differ from the original brief on purpose: with
// Black's king on a8 (anchor) or c6 (Scene 6) the brief's "g3 fails" and
// "g4 loses" claims are false in the tablebase. Black's king on a7, and the
// kings on b3/c5 in Scene 6, make every claim below true.
//
// Overlay colours: green = the move, blue = what a pawn guards or supports,
// red = Black's threat or blocker, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Turn a pawn majority into a passed pawn without letting one enemy pawn freeze it.';
const ANCHOR = '8/k7/8/6p1/8/8/6PP/K7 w - - 0 1';

export const creatingPassedPawnScenes = [
  {
    id: 'creating-passed-pawn-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment one: g3 lets one black pawn freeze both white pawns.',
    startFen: ANCHOR,
    moves: ['g2g3', 'g5g4', 'h2h3', 'g4h3'],
    betterMoves: {
      1: {
        a1a2: paragraphs('Ka2 is a good move: it keeps the win.', 'First, test g3 and see what goes wrong. Play g3.'),
        a1b1: paragraphs('Kb1 is a good move: it keeps the win.', 'First, test g3 and see what goes wrong. Play g3.'),
        a1b2: paragraphs('Kb2 is a good move: it keeps the win.', 'First, test g3 and see what goes wrong. Play g3.'),
        g2g4: paragraphs('g4 is a good move: it keeps the win.', 'First, test g3 and see what goes wrong. Play g3.'),
        h2h3: paragraphs('h3 is a good move: it keeps the win.', 'First, test g3 and see what goes wrong. Play g3.'),
      },
      3: {
        a1a2: paragraphs('Ka2 is a good move: it keeps the draw.', 'First, test h3 and see what goes wrong. Play h3.'),
        a1b1: paragraphs('Kb1 is a good move: it keeps the draw.', 'First, test h3 and see what goes wrong. Play h3.'),
        a1b2: paragraphs('Kb2 is a good move: it keeps the draw.', 'First, test h3 and see what goes wrong. Play h3.'),
      },
    },
    coachText: {
      1: paragraphs('Two pawns against one on the same side of the board is a pawn majority.', 'A majority does not give you a passed pawn by itself, because one enemy pawn can sometimes hold both of yours.', 'Test the natural idea first: bring the g-pawn forward.', 'Play g3.'),
      3: paragraphs('Black answered by pushing to g4.', 'That one pawn now blocks your g-pawn and attacks h3, the square your h-pawn needs.', 'Test whether the h-pawn can break through anyway.', 'Play h3.'),
    },
    visuals: {
      1: { arrows: [{ from: 'g2', to: 'g3', color: 'green' }] },
      3: { arrows: [{ from: 'g4', to: 'h3', color: 'red' }], note: 'Red shows the g4 blocker attacking h3.' },
    },
    completionText: paragraphs('The majority is frozen, and Black’s pawn has broken through instead.', 'g3 already gave away the win: Black’s reply blocked g3 and attacked h3 at the same time.', 'A majority only works if you keep the flexibility to create a lever later.'),
  },
  {
    id: 'creating-passed-pawn-2',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment two: h4 makes contact before the g-pawn can recapture.',
    startFen: ANCHOR,
    moves: ['h2h4', 'g5h4', 'g2g3', 'h4g3'],
    betterMoves: {
      1: {
        a1a2: paragraphs('Ka2 is a good move: it keeps the win.', 'First, test h4 and see what goes wrong. Play h4.'),
        a1b1: paragraphs('Kb1 is a good move: it keeps the win.', 'First, test h4 and see what goes wrong. Play h4.'),
        a1b2: paragraphs('Kb2 is a good move: it keeps the win.', 'First, test h4 and see what goes wrong. Play h4.'),
        g2g4: paragraphs('g4 is a good move: it keeps the win.', 'First, test h4 and see what goes wrong. Play h4.'),
        h2h3: paragraphs('h3 is a good move: it keeps the win.', 'First, test h4 and see what goes wrong. Play h4.'),
      },
      3: {
        a1a2: paragraphs('Ka2 is a good move: it keeps the draw.', 'First, test g3 and see what goes wrong. Play g3.'),
        a1b1: paragraphs('Kb1 is a good move: it keeps the draw.', 'First, test g3 and see what goes wrong. Play g3.'),
        a1b2: paragraphs('Kb2 is a good move: it keeps the draw.', 'First, test g3 and see what goes wrong. Play g3.'),
      },
    },
    coachText: {
      1: paragraphs('Same position.', 'Now test the other natural idea: challenge Black’s pawn straight away with the h-pawn.', 'Play h4.'),
      3: paragraphs('Black took on h4.', 'Your g-pawn on g2 is too far back to recapture there.', 'See what happens when it comes forward now.', 'Play g3.'),
    },
    visuals: {
      1: { arrows: [{ from: 'h2', to: 'h4', color: 'green' }, { from: 'g5', to: 'h4', color: 'red' }], note: 'Green is the move we are testing. Red shows Black’s pawn can capture on h4.' },
      3: { arrows: [{ from: 'g2', to: 'g3', color: 'green' }], note: 'Your g-pawn is too far back to recapture on h4.' },
    },
    completionText: paragraphs('Too early.', 'h4 made contact before the g-pawn was close enough to recapture.', 'So g3 lets Black freeze your pawns, and h4 lets Black capture before the g-pawn can help.', 'The right first move has to solve both problems.'),
  },
  {
    id: 'creating-passed-pawn-3',
    distinctnessNote: 'The fix, played as one line: h3 guards g4, g3 comes up, and h4 creates the lever.',
    startFen: ANCHOR,
    moves: ['h2h3', 'a7a8', 'g2g3', 'a8a7', 'h3h4', 'g5h4', 'g3h4'],
    coachText: {
      1: paragraphs('You have seen why both pushes fail.', 'The answer is h3. It guards g4, so Black can no longer freeze your pawns there, and Black’s pawn on g5 cannot capture it.', 'Play h3.'),
      3: paragraphs('Now g3 is safe.', 'In the first test, g3 let Black push to g4. Now your h3-pawn would simply capture that pawn.', 'Bring the g-pawn up so it can support the next push.', 'Play g3.'),
      5: paragraphs('Everything is prepared.', 'Push the h-pawn to make contact. If Black captures on h4, your g-pawn is ready to recapture.', 'Play h4.'),
      7: paragraphs('Black took on h4.', 'In the second test, your g-pawn was too far back. This time it is waiting on g3.', 'Recapture, and your pawn on h4 is passed.', 'Play gxh4.'),
    },
    visuals: {
      1: { arrows: [{ from: 'h2', to: 'h3', color: 'green' }], squares: [{ square: 'g4', color: 'blue' }], note: 'Blue is g4: once your pawn is on h3, it guards that square.' },
      3: { arrows: [{ from: 'g2', to: 'g3', color: 'green' }, { from: 'h3', to: 'g4', color: 'blue' }], note: 'Blue shows your h3-pawn guarding g4. Green is the next move.' },
      5: { arrows: [{ from: 'h3', to: 'h4', color: 'green' }, { from: 'g3', to: 'h4', color: 'blue' }], note: 'Green is the push. Blue shows your g3-pawn ready to recapture on h4.' },
      7: { arrows: [{ from: 'g3', to: 'h4', color: 'green' }], note: 'Green is the recapture that leaves you with a passed pawn.' },
    },
    refutations: {
      1: {
        g2g3: { text: paragraphs('You tested this already.', 'Black answers by pushing to g4, and one pawn holds both of yours.'), reply: 'g5g4' },
        h2h4: { text: paragraphs('You tested this too.', 'Black takes on h4 before your g-pawn can recapture.'), reply: 'g5h4' },
      },
    },
    completionText: paragraphs('Passed pawn created.', 'h3 stopped the freeze, g3 brought the support close, and h4 forced the exchange your g-pawn was ready for.', 'Prepare the capture before you create the contact.'),
  },
  {
    id: 'creating-passed-pawn-4',
    distinctnessNote: 'One variable changed: with Black’s pawn on g6, h4 is no longer a mistake.',
    startFen: '8/k7/6p1/8/8/8/6PP/K7 w - - 0 1',
    moves: ['h2h4', 'a7a8', 'g2g4', 'a8a7', 'h4h5', 'g6h5', 'g4h5'],
    coachText: {
      1: paragraphs('One thing changed: Black’s pawn is on g6 instead of g5.', 'With the pawn on g5, h4 failed at once. From g6, Black’s pawn guards h5, not h4, so the push is safe.', 'Play h4.'),
      3: paragraphs('Black’s pawn cannot reach h4, so there is time to bring the g-pawn up beside it.', 'Play g4.'),
      5: paragraphs('Both pawns are in place.', 'Now make contact: if Black captures on h5, your g4-pawn recaptures.', 'Play h5.'),
      7: paragraphs('Black took on h5.', 'Recapture with the g-pawn, and you have a passed pawn.', 'Play gxh5.'),
    },
    visuals: {
      1: { arrows: [{ from: 'h2', to: 'h4', color: 'green' }], squares: [{ square: 'h5', color: 'red' }, { square: 'f5', color: 'red' }], note: 'Red shows the squares Black’s g6-pawn guards. h4 is not one of them.' },
      3: { arrows: [{ from: 'g2', to: 'g4', color: 'green' }], note: 'Green brings the g-pawn up beside the h-pawn.' },
      5: { arrows: [{ from: 'h4', to: 'h5', color: 'green' }, { from: 'g4', to: 'h5', color: 'blue' }], note: 'Blue shows your g4-pawn ready to recapture on h5.' },
      7: { arrows: [{ from: 'g4', to: 'h5', color: 'green' }], note: 'Green is the recapture.' },
    },
    completionText: paragraphs('Same idea, different move order.', 'With Black’s pawn on g5, h4 was too early. On g6, h4 is safe, because Black’s pawn cannot capture it.', 'Do not memorise the pawn move. Check which captures are possible.'),
  },
  {
    id: 'creating-passed-pawn-5',
    practiceEligible: true,
    distinctnessNote: 'Transfer to the a- and b-files.',
    startFen: '8/7k/8/1p6/8/8/PP6/7K w - - 0 1',
    moves: ['a2a3', 'h7h8', 'b2b3', 'h8h7', 'a3a4', 'b5a4', 'b3a4'],
    coachText: {
      1: paragraphs('A new position with the same structure, on the other side of the board.', 'Black’s pawn on b5 could push to b4 and freeze your pawns.', 'So first move the a-pawn one square: from a3 it guards b4.', 'Play a3.'),
      3: paragraphs('Your a-pawn now guards b4.', 'Bring the b-pawn up so it can support the next push.', 'Play b3.'),
      5: paragraphs('Both pawns are ready.', 'Make contact: if Black captures on a4, your b3-pawn recaptures.', 'Play a4.'),
      7: paragraphs('Black took on a4.', 'Recapture with the b-pawn, and your a-pawn is passed.', 'Play bxa4.'),
    },
    visuals: {
      1: { arrows: [{ from: 'a2', to: 'a3', color: 'green' }], squares: [{ square: 'b4', color: 'blue' }], note: 'Blue is b4, which your a3-pawn will guard.' },
      3: { arrows: [{ from: 'b2', to: 'b3', color: 'green' }, { from: 'a3', to: 'b4', color: 'blue' }], note: 'Blue shows your a3-pawn guarding b4.' },
      5: { arrows: [{ from: 'a3', to: 'a4', color: 'green' }, { from: 'b3', to: 'a4', color: 'blue' }], note: 'Blue shows your b3-pawn ready to recapture on a4.' },
      7: { arrows: [{ from: 'b3', to: 'a4', color: 'green' }], note: 'Green is the recapture.' },
    },
    refutations: {
      1: {
        b2b3: { text: paragraphs('Black answers by pushing to b4.', 'That one pawn blocks your b-pawn and guards a3, the square your a-pawn needs.', 'Move the a-pawn first, so a push to b4 can be captured.'), reply: 'b5b4' },
        a2a4: { text: paragraphs('Black takes on a4 before your b-pawn can recapture.', 'Prepare the capture before you make contact.'), reply: 'b5a4' },
      },
    },
    completionText: paragraphs('Same structure, different files.', 'Prepare the outside pawn, bring the support pawn close, make contact, then recapture.'),
  },
  {
    id: 'creating-passed-pawn-6',
    practiceEligible: true,
    keyMoves: [7],
    distinctnessNote: 'A practical deep freeze: g4 loses to g5, while keeping the majority flexible holds the draw.',
    startFen: '8/8/6p1/1pk5/8/1K6/6PP/8 w - - 0 1',
    moves: ['h2h4', 'c5d4', 'g2g4', 'd4e4', 'h4h5', 'g6h5', 'g4h5', 'e4f5', 'b3b4', 'f5g5', 'b4b5', 'g5h5'],
    coachText: {
      1: paragraphs('Now a practical ending. Black has an active king and a queenside pawn.', 'Pushing g4 first would let Black answer g5 and freeze both of your pawns.', 'So start with the h-pawn: from h4 it controls g5.', 'Play h4.'),
      3: paragraphs('Your h4-pawn controls g5, so Black can no longer freeze your pawns.', 'Now the g-pawn can join it safely.', 'Play g4.'),
      5: paragraphs('Black’s king is coming for your pawns, so make contact before it arrives.', 'Play h5.'),
      7: paragraphs('Black took on h5.', 'This is the only move that holds: recapture, and your h-pawn is passed.', 'Play gxh5.'),
      9: paragraphs('Black’s king has to chase your passed h-pawn.', 'Use that time to go after Black’s queenside pawn.', 'Play Kb4.'),
      11: paragraphs('Black’s king is busy on the h-file, so take the b-pawn.', 'Play Kxb5.'),
    },
    visuals: {
      1: { arrows: [{ from: 'h2', to: 'h4', color: 'green' }], squares: [{ square: 'g5', color: 'blue' }], note: 'Blue is g5: from h4, your pawn controls it.' },
      3: { arrows: [{ from: 'g2', to: 'g4', color: 'green' }, { from: 'h4', to: 'g5', color: 'blue' }], note: 'Blue shows your h4-pawn controlling g5.' },
      5: { arrows: [{ from: 'h4', to: 'h5', color: 'green' }, { from: 'g4', to: 'h5', color: 'blue' }], note: 'Blue shows your g4-pawn ready to recapture.' },
      7: { arrows: [{ from: 'g4', to: 'h5', color: 'green' }], note: 'Green is the only recapture that holds.' },
      9: { arrows: [{ from: 'b3', to: 'b4', color: 'green' }] },
      11: { arrows: [{ from: 'b4', to: 'b5', color: 'green' }], note: 'Green takes Black’s last pawn.' },
    },
    refutations: {
      1: {
        g2g4: { text: paragraphs('This is the deep freeze.', 'Black’s pawn on g5 blocks your g-pawn and guards h4, so one pawn holds both of yours.', 'With your majority frozen, Black’s king and queenside pawn win the game.'), reply: 'g6g5' },
      },
    },
    completionText: paragraphs('Draw.', 'Your passed h-pawn kept Black’s king busy, which let your king take the b-pawn.', 'Had you pushed g4 first, Black’s reply would have frozen both pawns and won.', 'Before you create pawn contact, make sure the recapture you want is prepared.'),
  },
  // Real games below: positions and first moves are taken from master games
  // (PGN Mentor collections). Where the game ended, the line continues with
  // tablebase-verified play, and the copy says so.
  {
    id: 'creating-passed-pawn-7',
    practiceEligible: true,
    learnerSide: 'black',
    distinctnessNote: 'Real game: Spielmann–Rubinstein, St Petersburg 1909. The natural push f5 throws away the win; the king goes first.',
    startFen: '8/7K/3k1p2/6p1/8/8/5P2/8 b - - 0 74',
    moves: ['d6e5', 'h7g6', 'g5g4'],
    coachText: {
      1: paragraphs('A real game: Spielmann against Rubinstein, St Petersburg 1909. You are Black.', 'Pushing f5 looks natural, but it lets White’s king reach g6 and attack both pawns.', 'Rubinstein brought his king up first: on e5 it guards f6 and f5.', 'Play Ke5.'),
      3: paragraphs('White’s king came to g6, but your king guards f6.', 'Now the g-pawn can advance. Spielmann resigned after this move.', 'Play g4.'),
    },
    visuals: {
      1: { arrows: [{ from: 'd6', to: 'e5', color: 'green' }], squares: [{ square: 'f5', color: 'blue' }, { square: 'g6', color: 'red' }], note: 'Blue are the squares your king will guard. Red is the square White’s king is heading for.' },
      3: { arrows: [{ from: 'g5', to: 'g4', color: 'green' }, { from: 'e5', to: 'f6', color: 'blue' }], note: 'Blue shows your king guarding f6, so the g-pawn is free to advance.' },
    },
    refutations: {
      1: {
        f6f5: { text: paragraphs('White’s king goes to g6 and attacks both of your pawns.', 'With the pawns loose, the win is gone. Bring the king up first.'), reply: 'h7g6' },
      },
    },
    completionText: paragraphs('Rubinstein won the game.', 'The natural push would have left both pawns undefended. He supported them with his king first, and only then pushed.', 'Pawns need their king’s support before they move.'),
  },
  {
    id: 'creating-passed-pawn-8',
    practiceEligible: true,
    distinctnessNote: 'Real game: Kramnik–Topalov, Las Vegas 1999 (rapid). h5 fixes the blocker; g5 throws away the win.',
    startFen: '8/4K1k1/7p/8/6PP/8/8/8 w - - 1 60',
    moves: ['h4h5', 'g7g8', 'e7f6', 'g8h7', 'f6f7', 'h7h8', 'f7g6', 'h8g8', 'g6h6'],
    coachText: {
      1: paragraphs('You are White. Pushing g5 lets Black take on g5, and the win is gone.', 'Kramnik played h5. It fixes Black’s pawn on h6, where his king can win it.', 'Play h5.'),
      3: paragraphs('Topalov resigned here. The rest shows why.', 'Black’s h6-pawn cannot move, so your king simply walks over to it.', 'Play Kf6.'),
      5: paragraphs('Keep Black’s king pushed into the corner.', 'Play Kf7.'),
      7: paragraphs('Your king is one step from the h6-pawn.', 'Play Kg6.'),
      9: paragraphs('Take the pawn. Your g-pawn is now passed, with your king beside it.', 'Play Kxh6.'),
    },
    visuals: {
      1: { arrows: [{ from: 'h4', to: 'h5', color: 'green' }], note: 'After h5, Black’s h6 pawn can never move again.' },
      3: { arrows: [{ from: 'e7', to: 'f6', color: 'green' }] },
      5: { arrows: [{ from: 'f6', to: 'f7', color: 'green' }], note: 'Green keeps Black’s king in the corner.' },
      7: { arrows: [{ from: 'f7', to: 'g6', color: 'green' }] },
      9: { arrows: [{ from: 'g6', to: 'h6', color: 'green' }], note: 'Green wins the blocker.' },
    },
    refutations: {
      1: {
        g4g5: { text: paragraphs('Black takes on g5, and one of your pawns is gone.', 'Fix Black’s pawn first, so it can never capture anything.'), reply: 'h6g5' },
      },
    },
    completionText: paragraphs('A passed pawn without a single exchange.', 'h5 fixed Black’s only pawn, and the king removed it.', 'Sometimes the right push is the one that stops the enemy pawn from ever moving.'),
  },
  {
    id: 'creating-passed-pawn-9',
    practiceEligible: true,
    distinctnessNote: 'Real game: Kramnik–Aronian, Amber blindfold 2007. Fix the queenside first, bring the king, then make the kingside contact.',
    startFen: '8/8/7p/1p6/5kPP/7K/1P6/8 w - - 0 50',
    moves: ['b2b4', 'f4e5', 'h3g3', 'e5e4', 'g4g5', 'e4d3', 'g5h6'],
    coachText: {
      1: paragraphs('You are White, with two kingside pawns against one and a queenside pawn to protect.', 'Pushing g5 now lets Black take on g5 and hold.', 'Kramnik first played b4, fixing Black’s b-pawn so it can never run.', 'Play b4.'),
      3: paragraphs('Bring your king closer to the kingside pawns.', 'Play Kg3.'),
      5: paragraphs('Black’s king is heading for your queenside pawn, away from the kingside.', 'Now make contact on the kingside.', 'Play g5.'),
      7: paragraphs('Black did not take on g5.', 'Take on h6, and your h-pawns are passed, with Black’s king far away.', 'Play gxh6.'),
    },
    visuals: {
      1: { arrows: [{ from: 'b2', to: 'b4', color: 'green' }], note: 'After b4, Black’s b5 pawn is blocked for good.' },
      3: { arrows: [{ from: 'h3', to: 'g3', color: 'green' }], note: 'Green brings the king toward the kingside pawns.' },
      5: { arrows: [{ from: 'g4', to: 'g5', color: 'green' }, { from: 'h6', to: 'g5', color: 'red' }], note: 'Red is Black’s possible capture.' },
      7: { arrows: [{ from: 'g5', to: 'h6', color: 'green' }], note: 'Green captures and leaves you with passed pawns.' },
    },
    refutations: {
      1: {
        g4g5: { text: paragraphs('Black takes on g5, and the win slips away.', 'Deal with the queenside first, and bring the king before making contact.'), reply: 'h6g5' },
      },
    },
    completionText: paragraphs('Kramnik won the game.', 'He did not rush the kingside push. He fixed the queenside pawn, brought the king, and only then made contact.', 'Prepare first, then create the passer.'),
  },
].map((scene, index, all) => ({
  name: 'Creating a Passed Pawn',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'creating-passed-pawn-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
