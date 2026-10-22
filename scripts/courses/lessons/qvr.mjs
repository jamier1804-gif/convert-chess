// Queen against Rook: winning the Philidor position, for the 2000+ tier.
// You are White, with a queen against Black's rook and king huddled in the
// corner.
//   Scene 1: reach the Philidor position with Black to move (queen checks
//            keep the king in the corner, king to c6, queen to a5), then
//            separate the rook and fork it with check.
//   Scene 2: when the same position has White to move, use the queen
//            triangle (Qe5+, Qa1+, Qa5) to hand the move to Black.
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
// Black's rook has wandered off; best play for both sides reaches the
// Philidor position with Black to move in four White moves.
const BUILD_UP = '1k6/3K4/8/8/4Q3/1r6/8/8 w - - 0 1';
// The same position mirrored on the kingside.
const MIRRORED = '6k1/6r1/5K2/7Q/8/8/8/8 w - - 0 1';
// Svidler–Howell, Amsterdam 2010, after Black’s ...Rh6+.
const SVIDLER_HOWELL = '8/6k1/4K2r/8/4Q3/8/8/8 w - - 0 1';

export const qvrScenes = [
  {
    id: 'qvr-1',
    distinctnessNote: 'Foundation: from a loose position, queen checks keep Black’s king in the corner, the king walks to c6 and Qa5 reaches the Philidor position with Black to move (tablebase-best for both sides). The rook must leave its king, and forcing checks win it.',
    startFen: BUILD_UP,
    moves: ['e4e5', 'b8a7', 'e5c5', 'a7b8', 'd7c6', 'b3b7', 'c5a5', 'b7b1', 'a5e5', 'b8a7', 'e5d4', 'a7a8', 'd4h8', 'a8a7', 'h8h7', 'a7a6', 'h7b1'],
    coachText: {
      1: paragraphs(
        'Welcome to Queen against Rook, a win that even strong players fail to find.',
        'Black’s king and rook protect each other, so your job is to split them up.',
        'The tool for that is the Philidor position: Black’s king on b8, its rook right in front on b7, your king on c6 and your queen on a5.',
        'First you have to get there.',
        'Black’s rook has wandered off to b3, so start by pushing the king back towards the corner with a check.',
        'Play Qe5+.',
      ),
      3: paragraphs(
        'Black’s king went to a7.',
        'Check again from c5, so it stays in the corner.',
        'Play Qc5+.',
      ),
      5: paragraphs(
        'Black’s king went back to b8.',
        'Now bring your king to its Philidor square, c6.',
        'From there it guards b7 and c7, right in front of Black’s king.',
        'Play Kc6.',
      ),
      7: paragraphs(
        'Black’s rook came home to b7, to shield its king.',
        'Put your queen on a5, the last Philidor square.',
        'That is the Philidor position, and it is Black’s move.',
        'Whatever Black plays now, the king and rook come apart.',
        'Play Qa5.',
      ),
      9: paragraphs(
        'Black chose the toughest defence: the rook ran as far from your king as it could.',
        'Now the rook is no longer next to its king.',
        'Check the king from new angles until one check also attacks the rook.',
        'Play Qe5+.',
      ),
      11: paragraphs('Black’s king went to a7.', 'Check from d4.', 'Play Qd4+.'),
      13: paragraphs('Black’s king went back to a8.', 'Check along the back rank.', 'Play Qh8+.'),
      15: paragraphs(
        'Black’s king went to a7.',
        'Check from h7: the queen also attacks the rook on b1, along the diagonal.',
        'Black has to answer the check, so the rook cannot get away.',
        'Play Qh7+.',
      ),
      17: paragraphs('Black’s king moved, and the rook is yours.', 'Play Qxb1.'),
    },
    visuals: {
      1: go('e4', 'e5', { squares: [sq('c6', 'yellow'), sq('a5', 'yellow')], note: 'Yellow are the Philidor squares for your king and queen.' }),
      3: go('e5', 'c5'),
      5: go('d7', 'c6', { squares: [sq('b7', 'blue'), sq('c7', 'blue')], note: 'Blue are the squares your king guards from c6.' }),
      7: go('c5', 'a5', { squares: [sq('b8', 'red'), sq('b7', 'red')], note: 'Red are Black’s king and rook, about to be split.' }),
      9: go('a5', 'e5', { squares: [sq('b1', 'red')], note: 'Red is the rook, away from its king.' }),
      11: go('e5', 'd4'),
      13: go('d4', 'h8'),
      15: { arrows: [{ from: 'h8', to: 'h7', color: 'green' }, { from: 'h7', to: 'b1', color: 'red' }], note: 'Qh7+ checks the king and attacks the rook: one move, two threats.' },
      17: go('h7', 'b1'),
    },
    completionText: paragraphs(
      'You won the rook.',
      'Reach the Philidor position with Black to move, and the rook has to leave its king.',
      'Then check from new angles until one check also attacks the rook.',
      'Next: what if you reach the Philidor position and it is your move?',
    ),
  },
  {
    id: 'qvr-2',
    distinctnessNote: 'Tempo technique: Qe5+ Ka8 Qa1+ Kb8 Qa5 returns to the identical Philidor setup but changes whose turn it is, forcing the rook away.',
    startFen: PHILIDOR,
    moves: ['a5e5', 'b8a8', 'e5a1', 'a8b8', 'a1a5', 'b7b1'],
    coachText: {
      1: paragraphs(
        'This is the same Philidor position, but now it is your move. The clean technique is to lose one tempo safely, without breaking the box or lining your king and queen up for a rook check.',
        'Use a queen triangle: three queen moves that force the king out and back while your queen returns to a5. The pieces finish on the same squares, but Black will be the side to move.',
        'Begin the triangle with a check.',
        'Play Qe5+.',
      ),
      3: paragraphs(
        'The first check forced the king from b8 to a8.',
        'Now switch diagonals with Qa1+. This forces the king back to b8 while the rook stays beside it.',
        'Play Qa1+.',
      ),
      5: paragraphs(
        'The king returned to b8. Complete the triangle by returning the queen to a5.',
        'Compare the board with the start: every piece is on the same square, but now it is Black’s turn. That single tempo is the whole purpose of the triangle.',
        'Play Qa5.',
      ),
    },
    visuals: {
      1: go('a5', 'e5', { squares: [sq('b8', 'red')], note: 'Red is Black’s king, in check from e5.' }),
      3: go('e5', 'a1'),
      5: go('a1', 'a5', { squares: [sq('b7', 'red')], note: 'Red is the rook, which now has to move.' }),
    },
    refutations: {
      1: {
        a5c5: { text: paragraphs('You tested this already.', 'The rook checks from c7 and takes your queen.'), reply: 'b7c7' },
      },
    },
    completionText: paragraphs(
      'The triangle worked: Black had to move the rook away from its king.',
      'Remember why—not because Qe5+, Qa1+, and Qa5 are magic squares, but because the checks return to the same setup after spending one tempo.',
      'Now repeat the entire method on the other side of the board.',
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
        'Now transfer the method to the other side of the board. The target is mirrored: your king on f6 boxes in the king, and the rook on g7 is sheltering beside it.',
        'It is your move, so use the same three-move triangle to return the queen to h5 with Black to move.',
        'Start by forcing the king into the corner.',
        'Play Qd5+.',
      ),
      3: paragraphs('The king is on h8. Use the second leg of the triangle, checking from h1 to force it back.', 'Play Qh1+.'),
      5: paragraphs(
        'Return to h5. The original position is restored, but now Black must move—the triangle has spent exactly one tempo.',
        'Play Qh5.',
      ),
      7: paragraphs(
        'The rook had to abandon its king and ran to g1. Stop thinking about the Philidor setup now; the new goal is a checking double attack.',
        'Play Qd5+.',
      ),
      9: paragraphs('Each check changes the queen’s angle while the king has no time to help its rook. From e4, drive the king back to g8.', 'Play Qe4+.'),
      11: paragraphs('Check across the eighth rank. This places the queen ready to drop to a7, where it will attack g1.', 'Play Qa8+.'),
      13: paragraphs(
        'This is the finish to look for: Qa7+ checks the king and attacks the rook on g1 along the diagonal.',
        'Because Black must answer the check, the rook cannot escape.',
        'Play Qa7+.',
      ),
      15: paragraphs('The king moved. Complete the double attack by taking the rook.', 'Play Qxg1.'),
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
      'The repeatable method is: reach the Philidor setup, use a queen triangle only when you need to lose a tempo, then check from changing angles until a check also attacks the rook.',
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
        'This is not yet the Philidor position, so do not hunt for the triangle. First improve the king: it must get close enough to box in Black’s king while the queen controls the other escape squares.',
        'Black’s rook has just checked you. Step toward the target setup.',
        'Play Ke7.',
      ),
      3: paragraphs('The rook returned beside its king on g6. Check from d4 to push the king toward the edge while keeping the queen central.', 'Play Qd4+.'),
      5: paragraphs('The king reached g8. Qe5 is a quiet restricting move: it covers g7 and helps build the box instead of giving a pointless check.', 'Play Qe5.'),
      7: paragraphs('The rook fled to g1. Check from d5 to keep the king confined while you improve the setup.', 'Play Qd5+.'),
      9: paragraphs('Check from d3, keeping control without lining the queen up behind your king for a rook check.', 'Play Qd3+.'),
      11: paragraphs('Now bring the king to f6. The king is essential: from f6 it seals the escape squares that the queen cannot cover alone.', 'Play Kf6.'),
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
