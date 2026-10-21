// Queen against Rook: winning the Philidor position, for the 2000+ tier.
// You are White, with a queen against Black's rook and king huddled in the
// corner.
//   Scene 1: experiment. Qc5 looks like it takes squares, but Rc7+ skewers
//            your king and queen.
//   Scene 2: the fix: the queen triangle (Qe5+, Qa1+, Qa5) hands Black the
//            move in the same position. In zugzwang, the rook runs and a
//            queen fork catches it.
//   Scene 3: transfer, the same position mirrored on the kingside.
//   Scene 4: real game, Svidler–Howell 2010: the triangle in practice.
//
// Designed for ConvertChess and checked with the tablebase: with Black to
// move the rook falls in 10 plies, with White to move it takes 15, which is
// the triangle. Black always plays its most stubborn move. Every claim is
// checked by scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = squares your pieces control,
// red = a threat or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');
const go = (from, to, extra = {}) => ({ arrows: [{ from, to, color: 'green' }], ...extra });
const sq = (square, color) => ({ square, color });

const SUMMARY = 'Queen against rook: reach the Philidor position, hand the move to Black with a queen triangle, and the rook has to leave its king and gets forked.';
// The Philidor position, White to move.
const PHILIDOR = '1k6/1r6/2K5/Q7/8/8/8/8 w - - 0 1';
// The same position mirrored on the kingside.
const MIRRORED = '6k1/6r1/5K2/7Q/8/8/8/8 w - - 0 1';
// Svidler–Howell, Amsterdam 2010, after Black’s ...Rh6+.
const SVIDLER_HOWELL = '8/6k1/4K2r/8/4Q3/8/8/8 w - - 0 1';

const keepsNote = (san) => paragraphs(`${san} is a good move: it keeps the win.`, 'This example tests Qc5, so play that and see what goes wrong. Play Qc5.');
// Every move that keeps the win in the Philidor position, besides the test move.
const PHILIDOR_WINS = {
  c6c5: 'Kc5', c6d5: 'Kd5', c6d6: 'Kd6', a5a1: 'Qa1', a5e1: 'Qe1', a5a2: 'Qa2', a5d2: 'Qd2', a5a3: 'Qa3', a5a4: 'Qa4',
  a5d5: 'Qd5', a5e5: 'Qe5+', a5f5: 'Qf5', a5g5: 'Qg5', a5h5: 'Qh5', a5a6: 'Qa6', a5d8: 'Qd8+',
};

export const qvrScenes = [
  {
    id: 'qvr-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: in the Philidor position Qc5 looks like it takes squares, but Rc7+ skewers king and queen on the c-file, and the rook takes the queen.',
    startFen: PHILIDOR,
    moves: ['a5c5', 'b7c7', 'c6b5', 'c7c5', 'b5c5'],
    betterMoves: { 1: Object.fromEntries(Object.entries(PHILIDOR_WINS).map(([uci, san]) => [uci, keepsNote(san)])) },
    coachText: {
      1: paragraphs(
        'Welcome to Queen against Rook, a win that even strong players fail to find.',
        'Black’s king and rook are huddled in the corner, protecting each other.',
        'This is the Philidor position, and your job is to separate them.',
        'Test a natural move: put the queen on c5, next to your king.',
        'Play Qc5.',
      ),
      3: paragraphs(
        'The rook checked you from c7, and your queen is standing right behind your king.',
        'Your king cannot take the rook, because Black’s king protects it.',
        'Play Kb5.',
      ),
      5: paragraphs('The rook took your queen with check.', 'Take it back.', 'Play Kxc5.'),
    },
    visuals: {
      1: go('a5', 'c5', { squares: [sq('c7', 'yellow')], note: 'Yellow is c7, the square to watch.' }),
      3: { arrows: [{ from: 'c6', to: 'b5', color: 'green' }, { from: 'c7', to: 'c5', color: 'red' }], note: 'Red is the skewer: the rook checks your king and hits the queen behind it.' },
      5: go('b5', 'c5'),
    },
    completionText: paragraphs(
      'Two bare kings: a draw.',
      'That was a skewer: a check along a line, with your queen behind your king.',
      'Never put your king and queen on one line the rook can reach.',
    ),
  },
  {
    id: 'qvr-2',
    distinctnessNote: 'The fix: the queen triangle Qe5+ Ka8 Qa1+ Kb8 Qa5 returns to the Philidor position with Black to move. In zugzwang the rook must leave, and a series of queen checks ends in a fork.',
    startFen: PHILIDOR,
    moves: ['a5e5', 'b8a8', 'e5a1', 'a8b8', 'a1a5', 'b7b1', 'a5e5', 'b8a7', 'e5d4', 'a7a8', 'd4h8', 'a8a7', 'h8h7', 'a7a6', 'h7b1'],
    coachText: {
      1: paragraphs(
        'Same position.',
        'If it were Black to move, every rook move would lose the rook. Black is not in zugzwang yet: it is your move.',
        'So pass the move to Black with a queen triangle: three queen moves that come back to this exact position.',
        'Start with a check.',
        'Play Qe5+.',
      ),
      3: paragraphs('Black’s king went to the corner.', 'Check again, along the a-file.', 'Play Qa1+.'),
      5: paragraphs(
        'Black’s king stepped back to b8.',
        'Now return to a5. It is the same position, but now Black has to move.',
        'Play Qa5.',
      ),
      7: paragraphs(
        'Every Black move now loses something. Black’s rook left its king and ran as far away as it could, to b1.',
        'Now chase the king with checks until one of them also hits the rook.',
        'Play Qe5+.',
      ),
      9: paragraphs('Black’s king went to a7.', 'Check from d4.', 'Play Qd4+.'),
      11: paragraphs('Black’s king went back to a8.', 'Check along the back rank.', 'Play Qh8+.'),
      13: paragraphs(
        'Black’s king went to a7.',
        'Check from h7: the queen also attacks the rook on b1, along the diagonal.',
        'Play Qh7+.',
      ),
      15: paragraphs('Black’s king had to move, and the rook is free to take.', 'Play Qxb1.'),
    },
    visuals: {
      1: go('a5', 'e5', { squares: [sq('b8', 'red')], note: 'Red is Black’s king, in check from e5.' }),
      3: go('e5', 'a1'),
      5: go('a1', 'a5', { squares: [sq('b7', 'red')], note: 'Red is the rook, which now has to move.' }),
      7: go('a5', 'e5', { squares: [sq('b1', 'red')], note: 'Red is the rook, far from its king.' }),
      9: go('e5', 'd4'),
      11: go('d4', 'h8'),
      13: { arrows: [{ from: 'h8', to: 'h7', color: 'green' }, { from: 'h7', to: 'b1', color: 'red' }], note: 'Red is the fork: the queen checks the king and attacks the rook.' },
      15: go('h7', 'b1'),
    },
    refutations: {
      1: {
        a5c5: { text: paragraphs('You tested this already.', 'The rook checks from c7 and takes your queen.'), reply: 'b7c7' },
      },
    },
    completionText: paragraphs(
      'You won the rook.',
      'In the Philidor position, Black to move loses the rook: if it is your move, pass it back with a queen triangle.',
      'Once the rook leaves its king, look for a check that also attacks it.',
    ),
  },
  {
    id: 'qvr-3',
    practiceEligible: true,
    distinctnessNote: 'Transfer: the Philidor position mirrored on the kingside. The triangle Qd5+ Kh8 Qh1+ Kg8 Qh5, then the same chase and fork.',
    startFen: MIRRORED,
    moves: ['h5d5', 'g8h8', 'd5h1', 'h8g8', 'h1h5', 'g7g1', 'h5d5', 'g8h7', 'd5e4', 'h7g8', 'e4a8', 'g8h7', 'a8a7', 'h7h6', 'a7g1'],
    coachText: {
      1: paragraphs(
        'The same position on the other side of the board.',
        'It is your move, so Black is not in zugzwang yet.',
        'Pass the move with the queen triangle, starting with a check.',
        'Play Qd5+.',
      ),
      3: paragraphs('Black’s king went to the corner.', 'Check along the h-file.', 'Play Qh1+.'),
      5: paragraphs('Back to h5: same position, Black to move.', 'Play Qh5.'),
      7: paragraphs('The rook ran to g1.', 'Chase the king with checks.', 'Play Qd5+.'),
      9: paragraphs('Black’s king went to h7.', 'Check from e4.', 'Play Qe4+.'),
      11: paragraphs('Black’s king went back to g8.', 'Check along the back rank.', 'Play Qa8+.'),
      13: paragraphs('Black’s king went to h7.', 'Check from a7: the queen also attacks the rook on g1.', 'Play Qa7+.'),
      15: paragraphs('Take the rook.', 'Play Qxg1.'),
    },
    visuals: {
      1: go('h5', 'd5', { squares: [sq('g8', 'red')], note: 'Red is Black’s king, in check from d5.' }),
      3: go('d5', 'h1'),
      5: go('h1', 'h5', { squares: [sq('g7', 'red')], note: 'Red is the rook, which now has to move.' }),
      7: go('h5', 'd5', { squares: [sq('g1', 'red')], note: 'Red is the rook, far from its king.' }),
      9: go('d5', 'e4'),
      11: go('e4', 'a8'),
      13: { arrows: [{ from: 'a8', to: 'a7', color: 'green' }, { from: 'a7', to: 'g1', color: 'red' }], note: 'Red is the fork: check, and the rook is attacked.' },
      15: go('a7', 'g1'),
    },
    completionText: paragraphs(
      'You won the rook again.',
      'Triangle to pass the move, then checks until a fork.',
    ),
  },
  {
    id: 'qvr-4',
    practiceEligible: true,
    distinctnessNote: 'Real game: Svidler–Howell, Amsterdam 2010. Svidler brings his king up, lets the rook come back next to its king, and uses the triangle Qd5+, Qh1+, Qh5 to reach the Philidor position with Black to move. After the resignation the scene plays on until the rook falls (Qh1+, Qg1+, Qxa7).',
    startFen: SVIDLER_HOWELL,
    // The game ends at 107.Qd5+ (Black resigned); the scene plays on to show
    // why: 107...Kh8 108.Qh1+ Kg8 109.Qg1+ Kh8 110.Qxa7, the most stubborn
    // defence and the fastest win of the rook (tablebase).
    moves: ['e6e7', 'h6g6', 'e4d4', 'g7g8', 'd4e5', 'g6g1', 'e5d5', 'g8h7', 'd5d3', 'h7g8', 'e7f6', 'g1g7', 'd3d5', 'g8h7', 'd5h1', 'h7g8', 'h1h5', 'g7a7', 'h5d5', 'g8h8', 'd5h1', 'h8g8', 'h1g1', 'g8h8', 'g1a7'],
    coachText: {
      1: paragraphs(
        'A real game: Svidler against Howell, Amsterdam 2010. You are White.',
        'Black’s rook has just checked you.',
        'Step towards Black’s king.',
        'Play Ke7.',
      ),
      3: paragraphs('Black’s rook went to g6, next to its king.', 'Check from d4.', 'Play Qd4+.'),
      5: paragraphs('Black’s king went to g8.', 'Bring the queen to e5, where it covers g7.', 'Play Qe5.'),
      7: paragraphs('Black’s rook ran to g1.', 'Check from d5.', 'Play Qd5+.'),
      9: paragraphs('Black’s king went to h7.', 'Check again, from d3.', 'Play Qd3+.'),
      11: paragraphs('Black’s king went back to g8.', 'Bring your king up to f6.', 'Play Kf6.'),
      13: paragraphs(
        'Black’s rook came back to g7, next to its king.',
        'Now use the triangle from the last example: three queen moves to reach the Philidor position with Black to move.',
        'Play Qd5+.',
      ),
      15: paragraphs('Black’s king went to h7.', 'Check along the h-file.', 'Play Qh1+.'),
      17: paragraphs(
        'Black’s king went back to g8.',
        'Now Qh5: the Philidor position, with Black to move.',
        'Play Qh5.',
      ),
      19: paragraphs(
        'Zugzwang did its job: the rook left its king and went to a7.',
        'Check from d5. Howell resigned after this move; play on to see why.',
        'Play Qd5+.',
      ),
      21: paragraphs('Black’s king went to h8.', 'Check along the h-file again.', 'Play Qh1+.'),
      23: paragraphs('Black’s king went back to g8.', 'Check from g1, on the same diagonal as the rook on a7.', 'Play Qg1+.'),
      25: paragraphs('Black’s king went to h8.', 'Nothing guards the rook on a7. Take it.', 'Play Qxa7.'),
    },
    visuals: {
      1: go('e6', 'e7'),
      3: go('e4', 'd4'),
      5: go('d4', 'e5', { squares: [sq('g7', 'blue')], note: 'Blue is g7, which the queen covers from e5.' }),
      7: go('e5', 'd5'),
      9: go('d5', 'd3'),
      11: go('e7', 'f6'),
      13: go('d3', 'd5', { squares: [sq('h5', 'yellow')], note: 'Yellow is h5, where the triangle ends.' }),
      15: go('d5', 'h1'),
      17: go('h1', 'h5', { squares: [sq('g7', 'red')], note: 'Red is the rook, which now has to move.' }),
      19: go('h5', 'd5', { squares: [sq('a7', 'red')], note: 'Red is the rook, far from its king.' }),
      21: go('d5', 'h1'),
      23: go('h1', 'g1', { squares: [sq('a7', 'red')], note: 'Red is the rook, on the queen’s diagonal from g1.' }),
      25: go('g1', 'a7'),
    },
    completionText: paragraphs(
      'You won the rook.',
      'Howell resigned after Qd5+: whatever Black plays, the rook is lost within three moves, as you just saw.',
      'Svidler used exactly the method you learned: reach the Philidor position, triangle to pass the move, then check.',
    ),
  },
].map((scene, index, all) => ({
  name: 'Queen against Rook',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'qvr-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
