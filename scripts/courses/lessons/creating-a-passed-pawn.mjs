// Creating a Passed Pawn: one investigation of a pawn majority, built on the
// Distant Opposition model. Scenes 1-5 share one anchor position: two failed
// experiments, then the fix, step by step. Scene 6 changes one variable,
// Scene 7 is an unguided transfer, Scene 8 a practical ending.
//
// Every claim here is checked by scripts/courses/lib/verifyLesson.mjs at
// build time. The positions differ from the original brief on purpose: with
// Black's king on a8 (anchor) or c6 (Scene 8) the brief's "g3 fails" and
// "g4 loses" claims are false in the tablebase. Black's king on a7, and the
// kings on b3/c5 in Scene 8, make every claim below true.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Turn a pawn majority into a passed pawn without letting one enemy pawn freeze it.';
const ANCHOR = '8/k7/8/6p1/8/8/6PP/K7 w - - 0 1';

export const creatingPassedPawnScenes = [
  {
    id: 'creating-a-passed-pawn-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment one: g3 lets one black pawn freeze both white pawns.',
    startFen: ANCHOR,
    moves: ['g2g3', 'g5g4', 'h2h3', 'g4h3'],
    coachText: {
      1: paragraphs('Two pawns against one on the same side of the board is a pawn majority.', 'A majority does not give you a passed pawn by itself, because one enemy pawn can sometimes hold both of yours.', 'Test the natural idea first: bring the g-pawn forward.', 'Play g3.'),
      3: paragraphs('Black answered with g4, and that one pawn now blocks your g-pawn.', 'Can the h-pawn break the freeze? Test it.', 'Play h3.'),
    },
    completionText: paragraphs('The majority is frozen, and Black’s pawn has broken through instead.', 'g3 already gave away the win: Black’s reply blocked g3 and attacked h3 at the same time.', 'A majority only works if you keep the flexibility to create a lever later.'),
  },
  {
    id: 'creating-a-passed-pawn-2',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment two: h4 makes contact before the g-pawn can recapture.',
    startFen: ANCHOR,
    moves: ['h2h4', 'g5h4', 'g2g3', 'h4g3'],
    coachText: {
      1: paragraphs('Same position.', 'Now test the other natural idea: challenge Black’s pawn straight away with the h-pawn.', 'Play h4.'),
      3: paragraphs('Black took on h4, and your g-pawn on g2 cannot recapture there.', 'Bring it forward and see what happens.', 'Play g3.'),
    },
    completionText: paragraphs('Too early.', 'h4 made contact before the g-pawn was close enough to recapture.', 'So g3 lets Black freeze your pawns, and h4 lets Black capture before the g-pawn can help.', 'The right first move has to solve both problems.'),
  },
  {
    id: 'creating-a-passed-pawn-3',
    distinctnessNote: 'The fix: h3 guards g4 and keeps both pawns flexible.',
    startFen: ANCHOR,
    moves: ['h2h3', 'a7a8'],
    coachText: {
      1: paragraphs('You have seen why both pushes fail.', 'You need a move that stops Black’s pawn from freezing yours, without letting Black capture anything.'),
    },
    coachPrompt: { 1: 'Which pawn move keeps both of your pawns flexible?' },
    hints: { 1: ['Which black pawn move froze your pawns in the first test?', 'Can the h-pawn move one square so that it guards g4?'] },
    refutations: {
      1: {
        g2g3: { text: paragraphs('You tested this already.', 'Black answers g4, and one pawn holds both of yours.'), reply: 'g5g4' },
        h2h4: { text: paragraphs('You tested this too.', 'Black takes on h4 before your g-pawn can recapture.'), reply: 'g5h4' },
      },
    },
    completionText: paragraphs('h3 keeps the structure flexible.', 'If Black ever pushes to g4, the h3-pawn captures it, and Black’s pawn on g5 cannot reach h3.', 'This is preparation, not progress for its own sake.'),
  },
  {
    id: 'creating-a-passed-pawn-4',
    distinctnessNote: 'With h3 played, g3 is safe: the move that failed in experiment one now works.',
    startFen: 'k7/8/8/6p1/8/7P/6P1/K7 w - - 1 2',
    moves: ['g2g3', 'a8a7'],
    coachText: {
      1: paragraphs('The h-pawn has done its job.', 'Now one pawn needs to come closer before you make contact.'),
    },
    coachPrompt: { 1: 'Which pawn should improve next?' },
    hints: { 1: ['Which pawn was too far away to recapture in the second test?', 'Bring the g-pawn close enough to support an h-pawn push.'] },
    completionText: paragraphs('Now g3 is safe.', 'In the first test, g3 allowed Black to push to g4. Now your h3-pawn would simply capture it.', 'The same move went from bad to good because you prepared it.'),
  },
  {
    id: 'creating-a-passed-pawn-5',
    distinctnessNote: 'The lever: h4 forces the exchange, and the g-pawn recaptures to make a passed pawn.',
    startFen: '8/k7/8/6p1/8/6PP/8/K7 w - - 1 3',
    moves: ['h3h4', 'g5h4', 'g3h4'],
    coachText: {
      1: paragraphs('Everything is prepared.'),
      3: paragraphs('Black took on h4.', 'Compare this with the second test: this time your g-pawn is waiting on g3.'),
    },
    coachPrompt: { 1: 'Which move forces the exchange you prepared for?', 3: 'Which recapture gives you a passed pawn?' },
    hints: { 1: ['Which white pawn can make contact with Black’s pawn on g5?', 'Push the h-pawn, ready to recapture with the g-pawn.'] },
    completionText: paragraphs('Passed pawn created.', 'In the second test, the g-pawn was too far away to recapture. This time it was ready on g3.', 'Prepare the capture before you create the contact.'),
  },
  {
    id: 'creating-a-passed-pawn-6',
    distinctnessNote: 'One variable changed: with Black’s pawn on g6, h4 is no longer a mistake.',
    startFen: '8/k7/6p1/8/8/8/6PP/K7 w - - 0 1',
    moves: ['h2h4', 'a7a8', 'g2g4', 'a8a7', 'h4h5', 'g6h5', 'g4h5'],
    coachText: {
      1: paragraphs('One thing changed: Black’s pawn is on g6 instead of g5.', 'With the pawn on g5, h4 failed at once. From g6, Black’s pawn cannot capture on h4.'),
      3: paragraphs('Black’s pawn cannot reach h4, so there is time to bring the g-pawn up.'),
      5: paragraphs('Both pawns are in place.'),
      7: paragraphs('Black took on h5.'),
    },
    coachPrompt: {
      1: 'Is the h-pawn push still a mistake here? Test it.',
      3: 'Which pawn should come up behind the h-pawn?',
      5: 'Which move creates the contact now?',
      7: 'Which recapture leaves you with a passed pawn?',
    },
    hints: { 1: ['Can Black’s pawn on g6 capture anything on h4?', 'Push the h-pawn two squares.'] },
    completionText: paragraphs('Same idea, different move order.', 'With Black’s pawn on g5, h4 was too early. On g6, h4 is safe, because Black’s pawn cannot capture it.', 'Do not memorise the pawn move. Check which captures are possible.'),
  },
  {
    id: 'creating-a-passed-pawn-7',
    practiceEligible: true,
    distinctnessNote: 'Transfer test on the a- and b-files, with no move given.',
    startFen: '8/7k/8/1p6/8/8/PP6/7K w - - 0 1',
    moves: ['a2a3', 'h7h8', 'b2b3', 'h8h7', 'a3a4', 'b5a4', 'b3a4'],
    coachText: {
      1: paragraphs('A new position, with the same kind of problem.'),
      3: paragraphs('Your a-pawn now guards b4.'),
      5: paragraphs('Both pawns are ready.'),
      7: paragraphs('Black took on a4.'),
    },
    coachPrompt: {
      1: 'Create a passed pawn.',
      3: 'Which pawn needs to come closer now?',
      5: 'Make contact.',
      7: 'Which recapture makes a passed pawn?',
    },
    hints: { 1: ['Which black pawn move could freeze both of your pawns?', 'Move the a-pawn one square so that it guards b4.'] },
    refutations: {
      1: {
        b2b3: { text: paragraphs('Black answers b4.', 'That one pawn blocks your b-pawn and guards a3, the square your a-pawn needs.', 'Which pawn can move first, so that b4 can be captured?'), reply: 'b5b4' },
        a2a4: { text: paragraphs('Black takes on a4 before your b-pawn can recapture.', 'Prepare the capture before you make contact.'), reply: 'b5a4' },
      },
    },
    completionText: paragraphs('Transfer complete.', 'Different files, same structure: prepare the outside pawn, bring the support pawn close, make contact, then recapture.'),
  },
  {
    id: 'creating-a-passed-pawn-8',
    practiceEligible: true,
    keyMoves: [7],
    distinctnessNote: 'A practical deep freeze: g4 loses to g5, while keeping the majority flexible holds the draw.',
    startFen: '8/8/6p1/1pk5/8/1K6/6PP/8 w - - 0 1',
    moves: ['h2h4', 'c5d4', 'g2g4', 'd4e4', 'h4h5', 'g6h5', 'g4h5', 'e4f5', 'b3b4', 'f5g5', 'b4b5', 'g5h5'],
    coachText: {
      1: paragraphs('This is the real test.', 'Black has an active king and a queenside pawn, and one kingside pawn against your two.', 'Your majority has to stay flexible, or Black’s king will take over.'),
      3: paragraphs('Your h4-pawn controls g5, so Black can no longer freeze your pawns.'),
      5: paragraphs('Black’s king is coming for your pawns.'),
      7: paragraphs('Black took on h5.'),
      9: paragraphs('Black’s king has to chase your passed h-pawn.', 'Use that time to go after Black’s queenside pawn.'),
      11: paragraphs('Black’s king is busy on the h-file.'),
    },
    coachPrompt: {
      1: 'Which pawn move stops your majority from being frozen?',
      3: 'Which pawn can now join the h-pawn safely?',
      5: 'How do you make contact before the king arrives?',
      7: 'Which recapture keeps the game alive?',
      9: 'Where should your king go?',
      11: 'Take Black’s last pawn.',
    },
    hints: { 1: ['Which black pawn move could freeze both of your kingside pawns?', 'Move the h-pawn so that it controls g5.'] },
    refutations: {
      1: {
        g2g4: { text: paragraphs('This is the deep freeze.', 'Black’s pawn on g5 blocks your g-pawn and guards h4, so one pawn holds both of yours.', 'With your majority frozen, Black’s king and queenside pawn win the game.'), reply: 'g6g5' },
      },
    },
    completionText: paragraphs('Draw.', 'Your passed h-pawn kept Black’s king busy, which let your king take the b-pawn.', 'Had you pushed g4 first, Black’s reply would have frozen both pawns and won.', 'Before you create pawn contact, make sure the recapture you want is prepared.'),
  },
].map((scene, index, all) => ({
  name: 'Creating a Passed Pawn',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'creating-a-passed-pawn-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
