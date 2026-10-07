// Pawn Race: equal pushes do not mean a draw. Count the race to the end:
// whose queen appears first, and is that promotion check?
//
// Anchor: Navara–Carlsen, Shamkir 2019 (classical). Black: Kg6, h3; White:
// Kd5, c6; Black to move. Both pawns need two pushes. ...h2 is the only
// winning move, because ...h1=Q comes with check on the long diagonal.
// Transfer: Karpov–Kasparov, World Championship 1987, where b7 is the only
// drawing move. Every claim is checked by scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Count a pawn race to the end: whose queen appears first, and does it come with check?';
const ANCHOR = '8/8/2P3k1/3K4/8/7p/8/8 b - - 0 58';

export const pawnRaceScenes = [
  {
    id: 'pawn-race-1',
    sceneRole: 'experiment',
    learnerSide: 'black',
    distinctnessNote: 'Experiment: treating equal pushes as a draw, Black spends a tempo on the king and throws away the win.',
    startFen: ANCHOR,
    moves: ['g6f7', 'c6c7', 'h3h2', 'c7c8q', 'h2h1q'],
    coachText: {
      1: paragraphs('This position is from Navara against Carlsen, Shamkir 2019. You are Black.', 'Both pawns need two pushes to promote, so it looks equal.', 'A natural idea is to bring your king back to stop White’s pawn. Test it.', 'Play Kf7.'),
      3: paragraphs('White pushed to c7, and your king is too late to stop it.', 'Now you have to race too.', 'Play h2.'),
      5: paragraphs('White promoted first. Your queen arrives one move later.', 'Play h1=Q+.'),
    },
    visuals: {
      1: { arrows: [{ from: 'g6', to: 'f7', color: 'green' }], squares: [{ square: 'h3', color: 'yellow' }, { square: 'c6', color: 'red' }], note: 'Yellow is your pawn. Red is White’s pawn, which the king is trying to stop.' },
      3: { arrows: [{ from: 'h3', to: 'h2', color: 'green' }], squares: [{ square: 'c8', color: 'red' }], note: 'Red is White’s promotion square, one move away.' },
      5: { arrows: [{ from: 'h2', to: 'h1', color: 'green' }], squares: [{ square: 'c8', color: 'red' }], note: 'Red is White’s new queen.' },
    },
    completionText: paragraphs('It is only a draw.', 'The king move cost a tempo, so White queened first and your queen arrived too late to win.'),
  },
  {
    id: 'pawn-race-2',
    sceneRole: 'experiment',
    learnerSide: 'black',
    distinctnessNote: 'Experiment: ...Kf5 walks onto the c8–f5 diagonal, so White’s promotion comes with check.',
    startFen: ANCHOR,
    moves: ['g6f5', 'c6c7', 'h3h2', 'c7c8q'],
    coachText: {
      1: paragraphs('Same position.', 'Another idea: bring the king toward the centre with Kf5.', 'Test it.', 'Play Kf5.'),
      3: paragraphs('White pushed to c7. Race your pawn.', 'Play h2.'),
    },
    visuals: {
      1: { arrows: [{ from: 'g6', to: 'f5', color: 'green' }], squares: [{ square: 'c8', color: 'yellow' }], note: 'Yellow is White’s promotion square. Watch the diagonal from c8 to f5.' },
      3: { arrows: [{ from: 'h3', to: 'h2', color: 'green' }, { from: 'c8', to: 'f5', color: 'red' }], note: 'Red is the diagonal a new queen on c8 would attack along.' },
    },
    completionText: paragraphs('White promotes with check and wins.', 'Your king stood on the c8–f5 diagonal, so White’s new queen arrived with check and you never got the time to promote.', 'In a race, look at where the new queen will check.'),
  },
  {
    id: 'pawn-race-3',
    keyMoves: [1],
    learnerSide: 'black',
    distinctnessNote: 'The fix: ...h2, the only winning move. ...h1=Q comes with check, and the queen then covers c8.',
    startFen: ANCHOR,
    moves: ['h3h2', 'c6c7', 'h2h1q', 'd5d6', 'h1h8'],
    coachText: {
      1: paragraphs('Count the whole race, not just the pushes.', 'If you push now, your pawn queens on h1 one move before White’s pawn reaches c8.', 'And h1=Q gives check, because White’s king on d5 stands on the long diagonal.', 'This is the only winning move. Play h2.'),
      3: paragraphs('White pushed to c7.', 'Promote with check: White must move the king instead of promoting.', 'Play h1=Q+.'),
      5: paragraphs('White’s king had to move.', 'Now put your queen on the eighth rank, where it controls c8.', 'Play Qh8.'),
    },
    visuals: {
      1: { arrows: [{ from: 'h3', to: 'h2', color: 'green' }, { from: 'h1', to: 'd5', color: 'red' }], note: 'Red is the long diagonal: a queen on h1 will check the king on d5.' },
      3: { arrows: [{ from: 'h2', to: 'h1', color: 'green' }, { from: 'h1', to: 'd5', color: 'red' }], note: 'Red shows the check your new queen gives.' },
      5: { arrows: [{ from: 'h1', to: 'h8', color: 'green' }, { from: 'h8', to: 'c8', color: 'blue' }], note: 'Blue shows your queen covering c8, White’s promotion square.' },
    },
    refutations: {
      1: {
        g6f7: paragraphs('You tested this already.', 'The king move costs a tempo, and the race becomes a draw.'),
        g6f5: { text: paragraphs('You tested this too.', 'White pushes to c7, and its queen will arrive with check on the c8–f5 diagonal.'), reply: 'c6c7' },
      },
    },
    completionText: paragraphs('Carlsen played h2 and won the game.', 'Both pawns needed two pushes, but your queen arrived with check, which gave you the extra tempo to stop White’s pawn.', 'Before you race, ask: who queens first, and does that promotion give check?'),
  },
  {
    id: 'pawn-race-4',
    practiceEligible: true,
    learnerSide: 'black',
    distinctnessNote: 'One variable changed: with White’s king on d6, ...h1=Q is no longer check, and the race is only a draw.',
    startFen: '8/8/2PK2k1/8/8/7p/8/8 b - - 0 58',
    moves: ['h3h2', 'c6c7', 'h2h1q', 'c7c8q'],
    coachText: {
      1: paragraphs('One thing changed: White’s king is on d6 instead of d5.', 'The pawns are exactly the same distance from promotion.', 'Push and see what changes.', 'Play h2.'),
      3: paragraphs('Your queen still arrives first.', 'Play h1=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'h3', to: 'h2', color: 'green' }], squares: [{ square: 'd6', color: 'yellow' }], note: 'Yellow is White’s king, now off the long diagonal.' },
      3: { arrows: [{ from: 'h2', to: 'h1', color: 'green' }], squares: [{ square: 'd6', color: 'yellow' }], note: 'Your queen will not attack the king on d6.' },
    },
    completionText: paragraphs('A draw.', 'With the king on d6, your promotion was not check, so White queened straight after you.', 'Same pushes, one square different, different result. The promotion move itself decides the race.'),
  },
  {
    id: 'pawn-race-5',
    practiceEligible: true,
    distinctnessNote: 'Side to move swapped: White moves first in the anchor position, and the race is a draw.',
    startFen: '8/8/2P3k1/3K4/8/7p/8/8 w - - 0 58',
    moves: ['c6c7', 'h3h2', 'c7c8q', 'h2h1q'],
    coachText: {
      1: paragraphs('Same position, but now White is to move. You are White.', 'Your pawn needs two pushes, and so does Black’s, but you move first.', 'Play c7.'),
      3: paragraphs('Your queen arrives first.', 'Play c8=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'c6', to: 'c7', color: 'green' }], squares: [{ square: 'h3', color: 'red' }], note: 'Red is Black’s pawn, also two pushes from promotion.' },
      3: { arrows: [{ from: 'c7', to: 'c8', color: 'green' }, { from: 'h1', to: 'd5', color: 'red' }], note: 'Red shows the check Black’s queen will give when it arrives on h1.' },
    },
    completionText: paragraphs('A draw.', 'You queened first, but Black’s queen then arrives with check, so neither side gains the decisive tempo.'),
  },
  {
    id: 'pawn-race-6',
    practiceEligible: true,
    keyMoves: [1],
    distinctnessNote: 'Real game: Karpov–Kasparov, World Championship 1987. Black queens first, but b7 is the only move that holds.',
    startFen: '8/8/1P6/8/3k4/8/p3K1P1/8 w - - 0 74',
    moves: ['b6b7', 'a2a1q', 'b7b8q'],
    coachText: {
      1: paragraphs('A real game: Karpov against Kasparov, World Championship 1987. You are White.', 'Black’s a-pawn queens in one move, and your b-pawn needs two.', 'But Black’s promotion will not be check, so you get time to queen as well.', 'Every other move loses. Play b7.'),
      3: paragraphs('Black queened first, but it was not check.', 'Promote now.', 'Play b8=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'b6', to: 'b7', color: 'green' }], squares: [{ square: 'a1', color: 'red' }, { square: 'e2', color: 'yellow' }], note: 'Red is Black’s promotion square. Yellow is your king, which a queen on a1 will not attack.' },
      3: { arrows: [{ from: 'b7', to: 'b8', color: 'green' }], note: 'Green promotes your pawn.' },
    },
    refutations: {
      1: {
        g2g4: { text: paragraphs('Black queens, and your b-pawn is still two moves away.', 'That race is lost. Push the b-pawn at once.'), reply: 'a2a1q' },
      },
    },
    completionText: paragraphs('Karpov played b7, and the game was drawn.', 'Black queened first, but its promotion was not check, so White’s queen arrived in time.', 'Queening first is not enough: the promotion also has to gain a tempo.'),
  },
].map((scene, index, all) => ({
  name: 'Pawn Race',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'pawn-race-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
