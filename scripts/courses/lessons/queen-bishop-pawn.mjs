// Queen vs Bishop Pawn: a c- or f-pawn on the second rank, with the defending
// king on the short side, often draws against a queen, because taking the
// pawn can be stalemate. White wins only when the king is close enough to
// break the stalemate or build a mating net: a4/b4/c4, e1/e2/e3, or g1-g4
// and closer when Black's king is on the long side.
//
// Follows a video lesson with a transcript, as supplied by the course author.
// The e2 line (Ka2 Kd2) is finished from the tablebase; the dream position is
// left where the instructor stops. Every claim is checked by
// scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Against a bishop pawn on the second rank, taking the pawn can be stalemate: you win only when your king is close enough to break the stalemate or build a mating net.';
const KB4 = '8/8/8/8/1K2Q3/8/1kp5/8 w - - 0 1';
const KE2 = '8/8/8/8/4Q3/8/1kp1K3/8 w - - 0 1';
const go = (from, to, extra = {}) => ({ arrows: [{ from, to, color: 'green' }], ...extra });

export const queenBishopPawnScenes = [
  {
    id: 'queen-bishop-pawn-1',
    distinctnessNote: 'The basic draw: with White’s king far away, Qb3+ Ka1 and Qxc2 is stalemate. Black gives up the pawn to force the draw.',
    startFen: '7K/8/8/8/8/2Q5/2p5/1k6 w - - 0 1',
    moves: ['c3b3', 'b1a1', 'b3c2'],
    coachText: {
      1: paragraphs(
        'Welcome to Queen vs Bishop Pawn.',
        'A bishop pawn is a c-pawn or an f-pawn, and against a queen it is surprisingly tricky.',
        'Black’s pawn is one step from queening, and your king is far away on h8.',
        'Your queen can stop the pawn, but stalemate ideas make it hard to win, just as against a rook pawn.',
        'Start by checking from b3.',
        'Play Qb3+.',
      ),
      3: paragraphs(
        'If Black’s king had stepped in front of the pawn, you would have had time to bring your king closer.',
        'Instead it went to the corner, and the pawn is ready to queen.',
        'Black is happy here: if you take the pawn, Black has no legal move.',
        'Test it.',
        'Play Qxc2.',
      ),
    },
    visuals: {
      1: go('c3', 'b3', { squares: [{ square: 'a1', color: 'yellow' }], note: 'Yellow is a1, the corner Black’s king wants.' }),
      3: go('b3', 'c2', { squares: [{ square: 'a2', color: 'red' }, { square: 'b1', color: 'red' }, { square: 'b2', color: 'red' }], note: 'Red shows the king’s squares your queen will cover from c2.' }),
    },
    completionText: paragraphs(
      'Stalemate: a draw.',
      'Unlike with a rook pawn, here Black gives up the pawn to force the draw.',
      'With the pawn on the second rank and Black’s king on the short side, this is generally a draw, unless your king stands on one of the right squares.',
    ),
  },
  {
    id: 'queen-bishop-pawn-2',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: with White’s king on b4, Qe2 Kb1 and the natural Kb3?? allows c1=N+, which checks the king and attacks the queen: a draw.',
    startFen: KB4,
    moves: ['e4e2', 'b2b1', 'b4b3', 'c2c1n'],
    coachText: {
      1: paragraphs(
        'A new position: now your king is on b4.',
        'With your king on a4, b4 or c4, this wins.',
        'Start by putting your queen on the second rank: the pawn then cannot move, because that would expose Black’s king.',
        'Play Qe2.',
      ),
      3: paragraphs(
        'Black’s king stepped off the second rank, to b1.',
        'Now bring your king closer, but carefully.',
        'Test the most natural square.',
        'Play Kb3.',
      ),
    },
    visuals: {
      1: go('e4', 'e2'),
      3: go('b4', 'b3', { squares: [{ square: 'c1', color: 'red' }], note: 'Red is c1, where the pawn promotes.' }),
    },
    completionText: paragraphs(
      'A draw.',
      'Black did not make a queen: the pawn became a knight, giving check and attacking your queen at the same time.',
      'You lose the queen, and with just a knight left, nobody can win.',
      'Remember this knight trick, whichever side you are on.',
    ),
  },
  {
    id: 'queen-bishop-pawn-3',
    practiceEligible: true,
    distinctnessNote: 'The fix: Qe2 Kb1 Ka3! (a knight on c1 would not check there). After c1=Q+ Kb3, Black’s new queen has no checks; Ka1 allows Qa2#.',
    startFen: KB4,
    moves: ['e4e2', 'b2b1', 'b4a3', 'c2c1q', 'a3b3', 'b1a1', 'e2a2'],
    coachText: {
      1: paragraphs('Same position.', 'Queen to the second rank again.', 'Play Qe2.'),
      3: paragraphs(
        'Black’s king stepped to b1 again.',
        'This time, approach from a3.',
        'A knight on c1 would not give check there.',
        'Play Ka3.',
      ),
      5: paragraphs(
        'Black made a queen, with check.',
        'Material is level, but now step up to b3.',
        'Black’s new queen has no checks, and if it moves away, your queen mates on b2.',
        'Play Kb3.',
      ),
      7: paragraphs('Black’s king ran to the corner.', 'Play Qa2#.'),
    },
    visuals: {
      1: go('e4', 'e2'),
      3: go('b4', 'a3'),
      5: go('a3', 'b3', { squares: [{ square: 'b2', color: 'red' }], note: 'Red is b2, where your queen mates if Black’s queen moves away.' }),
      7: go('e2', 'a2'),
    },
    refutations: {
      3: {
        b4b3: { text: paragraphs('You tested this already.', 'The pawn becomes a knight with check and attacks your queen.'), reply: 'c2c1n' },
      },
    },
    completionText: paragraphs(
      'Checkmate.',
      'Because your king was so close, you could even let the pawn become a queen.',
    ),
  },
  {
    id: 'queen-bishop-pawn-4',
    distinctnessNote: 'Another winning zone: with the king on e2, Qb4+ Ka2 Kd2 simply brings the king up; Kxc2 and Qb2# follow.',
    startFen: KE2,
    moves: ['e4b4', 'b2a2', 'e2d2', 'a2a1', 'd2c2', 'a1a2', 'b4b2'],
    coachText: {
      1: paragraphs(
        'A new position: your king is on e2.',
        'With your king on e1, e2 or e3, this wins too.',
        'Check the king first.',
        'Play Qb4+.',
      ),
      3: paragraphs(
        'Black’s king went to the side, to a2.',
        'No fancy mate is needed: just bring your king closer.',
        'Play Kd2.',
      ),
      5: paragraphs(
        'Take the pawn with the king.',
        'Black’s king still has a square, so it is not stalemate.',
        'Play Kxc2.',
      ),
      7: paragraphs('Play Qb2#.'),
    },
    visuals: {
      1: go('e4', 'b4'),
      3: go('e2', 'd2'),
      5: go('d2', 'c2', { squares: [{ square: 'a2', color: 'yellow' }], note: 'Yellow is a2, the square Black’s king keeps.' }),
      7: go('b4', 'b2'),
    },
    completionText: paragraphs('Checkmate.', 'From e2 your king arrived in time to take the pawn.'),
  },
  {
    id: 'queen-bishop-pawn-5',
    distinctnessNote: 'From e2, if Black answers Qb4+ with Kc1, it would be stalemated on its move; Kd3! gives back d1, and Kd1 Qd2# follows.',
    startFen: KE2,
    moves: ['e4b4', 'b2c1', 'e2d3', 'c1d1', 'b4d2'],
    coachText: {
      1: paragraphs('Same position.', 'Play Qb4+.'),
      3: paragraphs(
        'This time Black’s king went in front of the pawn, to c1.',
        'If it were Black’s turn now, Black would have no legal move: stalemate.',
        'So give the king a square on purpose, by stepping your king back.',
        'Play Kd3.',
      ),
      5: paragraphs('Black had to take the square you gave it.', 'Play Qd2#.'),
    },
    visuals: {
      1: go('e4', 'b4'),
      3: go('e2', 'd3', { squares: [{ square: 'd1', color: 'yellow' }], note: 'Yellow is d1, the square you are giving back.' }),
      5: go('b4', 'd2'),
    },
    completionText: paragraphs('Checkmate.', 'Sometimes the winning move is a king retreat that removes stalemate.'),
  },
  {
    id: 'queen-bishop-pawn-6',
    distinctnessNote: 'The wrong king square: from e4, Qb4+ Ka1 Qc3+ Kb1 Qb3+ Ka1 makes no progress. The king cannot reach the mating squares, and letting the pawn queen gives Black checks: a draw.',
    startFen: '8/8/8/8/2Q1K3/8/1kp5/8 w - - 0 1',
    moves: ['c4b4', 'b2a1', 'b4c3', 'a1b1', 'c3b3', 'b1a1'],
    coachText: {
      1: paragraphs(
        'A new position: your king is on e4, outside the winning squares.',
        'Try the same method.',
        'Play Qb4+.',
      ),
      3: paragraphs('Black’s king went to the corner.', 'Keep checking.', 'Play Qc3+.'),
      5: paragraphs('Check again.', 'Play Qb3+.'),
    },
    visuals: {
      1: go('c4', 'b4'),
      3: go('b4', 'c3'),
      5: go('c3', 'b3'),
    },
    completionText: paragraphs(
      'A draw.',
      'Black is back on a1, and your king is too far away to reach the squares it needs.',
      'Letting the pawn queen does not help either: the new queen would start checking your exposed king.',
    ),
  },
  {
    id: 'queen-bishop-pawn-7',
    distinctnessNote: 'Black’s king on the long side: Qd3+ Kc1 gives White a free king move, but from h8 it is still too far; Kb2 reaches the shelter: a draw.',
    startFen: '7K/8/8/8/8/2Q5/2p5/3k4 w - - 0 1',
    moves: ['c3d3', 'd1c1', 'h8g7', 'c1b2'],
    coachText: {
      1: paragraphs(
        'A new position: Black’s king is on the other side of the pawn, on d1.',
        'Your king is far away again.',
        'Check the king.',
        'Play Qd3+.',
      ),
      3: paragraphs(
        'Black’s king could not go to e1, because you would take the pawn, so it went to c1.',
        'Now the pawn is blocked by its own king, so you have a free move.',
        'Bring your king closer.',
        'Play Kg7.',
      ),
    },
    visuals: {
      1: go('c3', 'd3'),
      3: go('h8', 'g7', { squares: [{ square: 'b2', color: 'yellow' }], note: 'Yellow is b2, where Black’s king wants to go.' }),
    },
    completionText: paragraphs(
      'A draw.',
      'Black’s king reached b2, where it wants to be, and can keep hiding on a1.',
      'Your king started too far away.',
      'If it could reach a4, b4 or c4 in time, this would win, because Black loses a move getting to b2.',
    ),
  },
  {
    id: 'queen-bishop-pawn-8',
    practiceEligible: true,
    distinctnessNote: 'With the king on g4 (g1-g4 or closer), White pins with Qb3 and Qb2, ignores the promotion with Kf3, and mates with Qe2 after c1=Q.',
    startFen: '8/8/8/8/6K1/2Q5/2p5/3k4 w - - 0 1',
    moves: ['c3b3', 'd1d2', 'b3b2', 'd2d1', 'g4f3', 'c2c1q', 'b2e2'],
    coachText: {
      1: paragraphs(
        'A new position: the same setup, but your king is on g4.',
        'With your king anywhere from g1 to g4, or closer, this wins.',
        'Your king is on this side, so do not let Black’s king run to the short side.',
        'Line your queen up with the pawn and Black’s king, so the pawn cannot move.',
        'Play Qb3.',
      ),
      3: paragraphs('Black’s king stepped to d2.', 'Do the same along the second rank.', 'Play Qb2.'),
      5: paragraphs(
        'Black’s king went back to d1, and the pawn threatens to queen.',
        'Ignore it, and bring your king closer.',
        'Play Kf3.',
      ),
      7: paragraphs('Black made a queen.', 'Play Qe2#.'),
    },
    visuals: {
      1: go('c3', 'b3'),
      3: go('b3', 'b2'),
      5: go('g4', 'f3', { squares: [{ square: 'e2', color: 'red' }], note: 'Red is e2, your mating square.' }),
      7: go('b2', 'e2'),
    },
    completionText: paragraphs('Checkmate.', 'Again, a close king turned the promotion into a mating net.'),
  },
  {
    id: 'queen-bishop-pawn-9',
    distinctnessNote: 'With the pawn still on c3, White has time: Qd4 Kb3 Kg7 c2 Qa1 Kc4 Qc1, the dream position with the queen in front of the pawn.',
    startFen: '3Q3K/8/8/8/8/2p5/2k5/8 w - - 0 1',
    moves: ['d8d4', 'c2b3', 'h8g7', 'c3c2', 'd4a1', 'b3c4', 'a1c1'],
    coachText: {
      1: paragraphs(
        'A new position: the pawn is still on the third rank, so you have more time.',
        'Attack it.',
        'Play Qd4.',
      ),
      3: paragraphs(
        'Black’s king stepped to b3, still next to its pawn.',
        'Use the spare move to bring your king closer.',
        'Play Kg7.',
      ),
      5: paragraphs(
        'The pawn moved to c2.',
        'Take control of the queening square from the corner.',
        'Play Qa1.',
      ),
      7: paragraphs(
        'Black’s king cannot get any closer, so it stepped away to c4.',
        'Now put your queen directly in front of the pawn.',
        'Play Qc1.',
      ),
    },
    visuals: {
      1: go('d8', 'd4'),
      3: go('h8', 'g7'),
      5: go('d4', 'a1', { squares: [{ square: 'c1', color: 'blue' }, { square: 'b1', color: 'blue' }], note: 'Blue shows squares your queen controls on the first rank.' }),
      7: go('a1', 'c1'),
    },
    completionText: paragraphs(
      'This is the dream position.',
      'Your queen stands in front of the pawn, and Black’s king can never attack it there.',
      'Now you bring your king closer, move by move, and take the pawn.',
      'As the defender, look for stalemate and the knight promotion; as the attacker, get your king close enough first.',
    ),
  },
].map((scene, index, all) => ({
  name: 'Queen vs Bishop Pawn',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'queen-bishop-pawn-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
