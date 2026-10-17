// Pawn on the 7th Rank: White's rook is stuck in front of its a7 pawn. The
// defender draws with the rook behind the pawn and the king shuffling on g7
// and h7; the attacker wins whenever the rook can leave a8 with check, or the
// Rh8 / Rh7+ skewer works. Extra g- or h-pawns still draw; an extra f-pawn
// pushed to f6 wins.
//
// Follows a video lesson with a transcript, as supplied by the course author.
// The first example is finished to the rook capture from the tablebase.
// Every claim is checked by scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');
const keepsNote = (san, result, testSan) => paragraphs(`${san} is a good move: it keeps the ${result}.`, `This example tests ${testSan}, so play that and see what goes wrong. Play ${testSan}.`);

const SUMMARY = 'With the attacking rook in front of a seventh-rank pawn, the defender draws with the rook behind the pawn and the king on g7/h7; a rook move away with check wins.';
const BEHIND = 'R7/P5k1/8/8/8/8/6K1/r7 b - - 0 1';
const G_PAWN = 'R7/P5k1/6P1/2K5/8/8/8/r7 b - - 0 1';
const go = (from, to, extra = {}) => ({ arrows: [{ from, to, color: 'green' }], ...extra });

export const rookSeventhRankScenes = [
  {
    id: 'rook-seventh-1',
    distinctnessNote: 'Black’s rook beside the pawn on b7: Rf8+ clears a8 with check, the pawn queens with check and the queen takes b7.',
    startFen: 'R7/Pr3k2/8/8/8/8/6K1/8 w - - 0 1',
    moves: ['a8f8', 'f7f8', 'a7a8q', 'f8e7', 'a8b7'],
    coachText: {
      1: paragraphs(
        'Welcome to Rook in Front of the Pawn.',
        'In rook endings, the best place for your rook is usually behind a passed pawn.',
        'Sometimes it ends up in front instead, and once the pawn gets to the seventh, the outcome is usually clear one way or the other.',
        'Your rook is badly placed in front of the pawn, but Black’s is worse still, beside the pawn instead of behind it.',
        'Move your rook away with check, clearing a8.',
        'Play Rf8+.',
      ),
      3: paragraphs('Black took your rook, but a8 is free.', 'Promote, with check.', 'Play a8=Q+.'),
      5: paragraphs('Now pick up the rook on b7.', 'Play Qxb7+.'),
    },
    visuals: {
      1: go('a8', 'f8'),
      3: go('a7', 'a8'),
      5: go('a8', 'b7'),
    },
    completionText: paragraphs(
      'You win: a queen against a bare king.',
      'The key idea of this lesson: the rook in front of the pawn moves away with check, and the queening square is suddenly free.',
    ),
  },
  {
    id: 'rook-seventh-2',
    sceneRole: 'experiment',
    learnerSide: 'black',
    distinctnessNote: 'Experiment: with Black’s rook correctly on a1, ...Kf6? leaves the seventh rank and Rf8+ clears a8 with check.',
    startFen: BEHIND,
    moves: ['g7f6', 'a8f8'],
    betterMoves: {
      1: {
        a1a2: keepsNote('Ra2+', 'draw', 'Kf6'),
        a1a3: keepsNote('Ra3', 'draw', 'Kf6'),
        a1a4: keepsNote('Ra4', 'draw', 'Kf6'),
        a1a5: keepsNote('Ra5', 'draw', 'Kf6'),
        a1a6: keepsNote('Ra6', 'draw', 'Kf6'),
        g7h7: keepsNote('Kh7', 'draw', 'Kf6'),
      },
    },
    coachText: {
      1: paragraphs(
        'A new position: Black’s rook is now behind the pawn, on a1, and you are Black.',
        'From a1 it attacks the pawn and watches a8, so White’s rook cannot simply move away.',
        'Your rook must never leave the a-file.',
        'Your king looks close enough to win the pawn.',
        'Test it.',
        'Play Kf6.',
      ),
    },
    visuals: {
      1: go('g7', 'f6', { squares: [{ square: 'f8', color: 'red' }], note: 'Red is f8, where White’s rook can now check.' }),
    },
    completionText: paragraphs(
      'You lose.',
      'Your king left the seventh rank, so White’s rook moved away with check, and the pawn queens next move.',
      'The rook can only leave a8 with check, so your king must stay on the seventh rank.',
    ),
  },
  {
    id: 'rook-seventh-3',
    sceneRole: 'experiment',
    learnerSide: 'black',
    distinctnessNote: 'Experiment: ...Kf7? stays on the seventh rank but walks into Rh8!, and after ...Rxa7, Rh7+ skewers king and rook.',
    startFen: BEHIND,
    moves: ['g7f7', 'a8h8', 'a1a7', 'h8h7'],
    betterMoves: {
      1: {
        a1a2: keepsNote('Ra2+', 'draw', 'Kf7'),
        a1a3: keepsNote('Ra3', 'draw', 'Kf7'),
        a1a4: keepsNote('Ra4', 'draw', 'Kf7'),
        a1a5: keepsNote('Ra5', 'draw', 'Kf7'),
        a1a6: keepsNote('Ra6', 'draw', 'Kf7'),
        g7h7: keepsNote('Kh7', 'draw', 'Kf7'),
      },
    },
    coachText: {
      1: paragraphs(
        'Same position.',
        'This time, stay on the seventh rank but bring the king closer.',
        'Test it.',
        'Play Kf7.',
      ),
      3: paragraphs(
        'White’s rook went to h8, and the pawn threatens to queen.',
        'Checks will not save you either: White’s king just walks over to your rook.',
        'Take the pawn.',
        'Play Rxa7.',
      ),
    },
    visuals: {
      1: go('g7', 'f7'),
      3: go('a1', 'a7', { squares: [{ square: 'h7', color: 'red' }], note: 'Red is h7, where White’s rook checks next.' }),
    },
    completionText: paragraphs(
      'You lose.',
      'The check on h7 is a skewer: your king moves, and White takes your rook on a7.',
      'Leave the pawn alone; your king should not go after it.',
    ),
  },
  {
    id: 'rook-seventh-4',
    learnerSide: 'black',
    distinctnessNote: 'The draw: Black simply waits, shuffling the king between g7 and h7 with the rook behind the pawn.',
    startFen: BEHIND,
    moves: ['g7h7', 'g2f3', 'h7g7', 'f3f4', 'g7h7'],
    coachText: {
      1: paragraphs(
        'Same position.',
        'The right defence is to wait.',
        'Keep the rook behind the pawn and walk the king between g7 and h7, two squares where it is never in danger.',
        'Play Kh7.',
      ),
      3: paragraphs('White’s king is coming, but there is nothing to fear.', 'Shuffle back.', 'Play Kg7.'),
      5: paragraphs('Keep shuffling; there is no need to check or go anywhere.', 'Play Kh7.'),
    },
    visuals: {
      1: go('g7', 'h7'),
      3: go('h7', 'g7'),
      5: go('g7', 'h7'),
    },
    completionText: paragraphs(
      'A safe draw.',
      'Move the king between g7 and h7, or the rook up and down the a-file, and White gets nowhere.',
    ),
  },
  {
    id: 'rook-seventh-5',
    learnerSide: 'black',
    distinctnessNote: 'White’s king came to b6 to defend the pawn and free its rook: ...Rb1+ Kc5 ...Ra1 restores the setup.',
    startFen: 'R7/P5k1/1K6/8/8/8/8/r7 b - - 0 1',
    moves: ['a1b1', 'b6c5', 'b1a1'],
    coachText: {
      1: paragraphs(
        'A new position: White’s king came up to b6 and now defends the pawn.',
        'Now there is a real threat: with the pawn defended, White’s rook can go to b8 and the pawn promotes.',
        'Check the king away.',
        'Play Rb1+.',
      ),
      3: paragraphs('White’s king stepped back to c5, away from the pawn.', 'Return behind it.', 'Play Ra1.'),
    },
    visuals: {
      1: go('a1', 'b1', { squares: [{ square: 'b8', color: 'red' }], note: 'Red is b8, where White’s rook wants to go.' }),
      3: go('b1', 'a1'),
    },
    completionText: paragraphs(
      'A draw.',
      'It does not matter where White’s king is: when it reaches b6 or b7, check it away and return behind the pawn.',
    ),
  },
  {
    id: 'rook-seventh-6',
    sceneRole: 'experiment',
    learnerSide: 'black',
    distinctnessNote: 'Experiment: with an extra white pawn on g6, ...Ra5+? lets Kb6 defend a7 and attack the rook at once; Rb8 follows.',
    startFen: G_PAWN,
    moves: ['a1a5', 'c5b6', 'a5a1', 'a8b8'],
    betterMoves: {
      1: {
        a1a2: keepsNote('Ra2', 'draw', 'Ra5+'),
        a1a3: keepsNote('Ra3', 'draw', 'Ra5+'),
        a1a6: keepsNote('Ra6', 'draw', 'Ra5+'),
        a1c1: keepsNote('Rc1+', 'draw', 'Ra5+'),
      },
    },
    coachText: {
      1: paragraphs(
        'A new position: White has a second pawn, on g6, and this is still a draw.',
        'Leave your king on g7: it cannot take on g6, because White’s rook would leave with check.',
        'So you wait with the rook.',
        'Test bringing it up to a5, with check.',
        'Play Ra5+.',
      ),
      3: paragraphs(
        'White’s king defends the pawn and attacks your rook at the same time.',
        'You have no time to check from the b-file.',
        'Play Ra1.',
      ),
    },
    visuals: {
      1: go('a1', 'a5', { squares: [{ square: 'b6', color: 'red' }], note: 'Red is b6, where White’s king attacks a5.' }),
      3: go('a5', 'a1'),
    },
    completionText: paragraphs(
      'You lose.',
      'White’s rook is free, and the pawn queens.',
      'Wait on the a-file, but never on a5, where the king can attack your rook from b6.',
    ),
  },
  {
    id: 'rook-seventh-7',
    practiceEligible: true,
    learnerSide: 'black',
    distinctnessNote: 'The fix with the g-pawn: wait with ...Ra2, and answer Kb6 with ...Rb2+ and ...Ra2.',
    startFen: G_PAWN,
    moves: ['a1a2', 'c5b6', 'a2b2', 'b6c5', 'b2a2'],
    coachText: {
      1: paragraphs('Same position.', 'Wait on a safe square of the a-file.', 'Play Ra2.'),
      3: paragraphs('White’s king came to b6.', 'Check it away.', 'Play Rb2+.'),
      5: paragraphs('Back behind the pawn.', 'Play Ra2.'),
    },
    visuals: {
      1: go('a1', 'a2'),
      3: go('a2', 'b2'),
      5: go('b2', 'a2'),
    },
    refutations: {
      1: {
        a1a5: { text: paragraphs('You tested this already.', 'White’s king defends the pawn and attacks your rook from b6.'), reply: 'c5b6' },
      },
    },
    completionText: paragraphs(
      'A draw.',
      'Even two extra pawns do not win while your king keeps its safe square and your rook waits behind the pawn.',
    ),
  },
  {
    id: 'rook-seventh-8',
    learnerSide: 'black',
    distinctnessNote: 'With the extra pawn on h6, h7 alone is enough: ...Rb2+ against Kb6, then back to a2.',
    startFen: 'R7/P6k/1K5P/8/8/8/r7/8 b - - 0 1',
    moves: ['a2b2', 'b6c5', 'b2a2'],
    coachText: {
      1: paragraphs(
        'A new position: the extra pawn is on h6, and your king is on h7.',
        'Without g7, the h7 square is enough.',
        'Do not take on h6, because White’s rook would leave with check.',
        'White’s king just came to b6, so check it.',
        'Play Rb2+.',
      ),
      3: paragraphs('Back behind the pawn.', 'Play Ra2.'),
    },
    visuals: {
      1: go('a2', 'b2'),
      3: go('b2', 'a2'),
    },
    completionText: paragraphs(
      'A draw.',
      'If White ever lets the a-pawn go, take it: your king already blocks the other pawn.',
    ),
  },
  {
    id: 'rook-seventh-9',
    distinctnessNote: 'An extra f-pawn wins: f4, f5 and f6+ leave Black’s king no safe square; ...Kf7 allows Rh8, ...Rxa7 and the Rh7+ skewer.',
    startFen: 'R7/P5k1/8/2K5/8/8/r4P2/8 w - - 0 1',
    moves: ['f2f4', 'a2a1', 'f4f5', 'a1a2', 'f5f6', 'g7f7', 'a8h8', 'a2a7', 'h8h7'],
    coachText: {
      1: paragraphs(
        'A new position: you are White, and your extra pawn is on f2.',
        'An f-pawn is far enough from g7 and h7 to break Black’s defence.',
        'Black’s rook is tied to the a-file, so push the pawn.',
        'Play f4.',
      ),
      3: paragraphs('Keep pushing.', 'Play f5.'),
      5: paragraphs('Push again, with check.', 'Play f6+.'),
      7: paragraphs(
        'Black’s king had no good square.',
        'On the sixth rank, your rook would leave with check; on h7, your pawn would run to f7.',
        'Black chose f7, so threaten to queen.',
        'Play Rh8.',
      ),
      9: paragraphs('Black had to take the pawn.', 'Skewer the king and the rook.', 'Play Rh7+.'),
    },
    visuals: {
      1: go('f2', 'f4'),
      3: go('f4', 'f5'),
      5: go('f5', 'f6'),
      7: go('a8', 'h8', { squares: [{ square: 'h7', color: 'red' }], note: 'Red is h7, where your rook will check.' }),
      9: go('h8', 'h7'),
    },
    completionText: paragraphs(
      'You win the rook.',
      'With a g- or h-pawn, Black could wait forever; the f-pawn pushed the king off its safe squares.',
      'When one of these winning set-ups is available, push the pawn right up to the seventh.',
    ),
  },
].map((scene, index, all) => ({
  name: 'Rook in Front of the Pawn',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'rook-seventh-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
