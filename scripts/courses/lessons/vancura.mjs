// The Vancura and Short-Side Defence: rook-endgame defence beyond Philidor,
// for the 2000+ tier. You are Black, defending rook against rook and pawn.
//   Scene 1: experiment. The "rook behind the passed pawn" rule fails here:
//            White's king walks out of the checks to a7.
//   Scene 2: the Vancura. Rook beside the pawn, checks from the side.
//   Scene 3: experiment. Once the pawn is on a7, the king must stay on g7
//            or h7: Kf7 loses to the rook skewer.
//   Scene 4: the fix: king on h7, checks when White's king comes up.
//   Scene 5: experiment. With an f-pawn, the king steps to the long side and
//            White wins.
//   Scene 6: the fix: king to the short side, rook checks from the long side.
//   Scene 7: real game, Portisch–Gracs 1955: Gracs finds the Vancura.
//
// Designed for ConvertChess and checked with the tablebase. Every claim is
// checked by scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');
const go = (from, to, extra = {}) => ({ arrows: [{ from, to, color: 'green' }], ...extra });
const sq = (square, color) => ({ square, color });
const keepsNote = (san, testSan) => paragraphs(`${san} is a good move: it keeps the draw.`, `This example tests ${testSan}, so play that and see what goes wrong. Play ${testSan}.`);

const SUMMARY = 'Against a rook’s pawn, attack it from the side and keep your king on g7/h7; against a centre pawn, king to the short side, rook to the long side.';
// White's rook in front of its a-pawn; Black's rook on f1, Black to move.
const VANCURA = 'R7/6k1/P7/8/1K6/8/8/5r2 b - - 0 1';
// The pawn has reached a7, Black's rook is behind it, White's king on c6.
const PAWN_ON_A7 = 'R7/P5k1/2K5/8/8/8/8/r7 b - - 0 1';
// An f-pawn: Black’s king must leave f8, to the short side (g/h) or the long side.
const SHORT_SIDE = '2r2k2/8/R3K3/5P2/8/8/8/8 b - - 0 1';
// Portisch–Gracs, Hungarian Championship 1955, after White’s 65.Kd5.
const PORTISCH_GRACS = 'R7/6k1/P7/3K4/8/5r2/8/8 b - - 0 1';

export const vancuraScenes = [
  {
    id: 'vancura-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: the rule "rook behind the passed pawn" with Ra1 loses here. The checks run out and White’s king hides on a7.',
    startFen: VANCURA,
    moves: ['f1a1', 'b4b5', 'a1b1', 'b5a5', 'b1a1', 'a5b6', 'a1b1', 'b6a7'],
    betterMoves: { 1: { f1f6: keepsNote('Rf6', 'Ra1'), f1f4: keepsNote('Rf4+', 'Ra1') } },
    coachText: {
      1: paragraphs(
        'Welcome to the Vancura and Short-Side Defence: how to hold rook endings a pawn down when Philidor is not enough.',
        'You are Black. White has an a-pawn, with its rook in front of it on a8.',
        'You know the rule: rooks belong behind passed pawns.',
        'Test it here.',
        'Play Ra1.',
      ),
      3: paragraphs('White’s king walks up to its pawn.', 'Check it.', 'Play Rb1+.'),
      5: paragraphs('Keep checking.', 'Play Ra1+.'),
      7: paragraphs('White’s king keeps coming.', 'Play Rb1+.'),
    },
    visuals: {
      1: go('f1', 'a1', { squares: [sq('a6', 'red')], note: 'Red is White’s passed pawn.' }),
      3: go('a1', 'b1'),
      5: go('b1', 'a1'),
      7: go('a1', 'b1', { squares: [sq('a7', 'red')], note: 'Red is a7, where White’s king will hide.' }),
    },
    completionText: paragraphs(
      'White’s king has hidden on a7, in front of its own pawn, where your checks cannot reach it.',
      'Next White frees its rook and pushes the pawn: White wins.',
      'With the pawn on a6, the rule lets White’s king walk up and hide.',
    ),
  },
  {
    id: 'vancura-2',
    keyMoves: [3, 5, 7, 9],
    distinctnessNote: 'The Vancura: Rf6 attacks the pawn from the side, and every time White’s king comes to protect it, the only drawing move is a check from the side.',
    startFen: VANCURA,
    moves: ['f1f6', 'b4b5', 'f6f5', 'b5b6', 'f5f6', 'b6b7', 'f6f7', 'b7c6', 'f7f6', 'c6d5'],
    coachText: {
      1: paragraphs(
        'Same position.',
        'This time put your rook beside the pawn, on f6: this is the Vancura.',
        'From there it attacks the pawn, so White’s rook has to stay on a8 to defend it.',
        'Play Rf6.',
      ),
      3: paragraphs(
        'White’s king came up to protect the pawn, and now it is in your rook’s way.',
        'Check it from the side: this is the only move that draws.',
        'Play Rf5+.',
      ),
      5: paragraphs(
        'The king stepped forward.',
        'Keep checking from the side, the only drawing move.',
        'Play Rf6+.',
      ),
      7: paragraphs(
        'White’s king went to b7, looking for shelter.',
        'Check along the seventh rank: again the only drawing move.',
        'Play Rf7+.',
      ),
      9: paragraphs(
        'The king came out to c6.',
        'Check again from the side, the only drawing move.',
        'Play Rf6+.',
      ),
    },
    visuals: {
      1: go('f1', 'f6', { squares: [sq('a6', 'red')], note: 'Red is the pawn your rook attacks from the side.' }),
      3: go('f6', 'f5'),
      5: go('f5', 'f6'),
      7: go('f6', 'f7'),
      9: go('f7', 'f6', { squares: [sq('a6', 'red')], note: 'Red is the pawn, attacked again.' }),
    },
    refutations: {
      1: {
        f1a1: { text: paragraphs('You tested this already.', 'White’s king walks up, hides on a7, and the pawn runs through.'), reply: 'b4b5' },
      },
    },
    completionText: paragraphs(
      'A draw: White’s king has wandered off, and it can never shelter from checks from the side.',
      'Rook beside the pawn, king on g7: that is the Vancura.',
    ),
  },
  {
    id: 'vancura-3',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: with the pawn on a7 and Black’s rook behind it, the natural Kf7 loses to Rh8, and taking the pawn runs into the skewer Rh7+.',
    startFen: PAWN_ON_A7,
    moves: ['g7f7', 'a8h8', 'a1a7', 'h8h7', 'f7e6', 'h7a7'],
    betterMoves: {
      1: {
        g7h7: keepsNote('Kh7', 'Kf7'),
        a1a3: keepsNote('Ra3', 'Kf7'),
        a1a2: keepsNote('Ra2', 'Kf7'),
        a1c1: keepsNote('Rc1+', 'Kf7'),
      },
    },
    coachText: {
      1: paragraphs(
        'A new position: the pawn has reached a7, and your rook is behind it.',
        'White’s rook is stuck on a8, because moving it lets your rook take the pawn.',
        'Test the natural move: bring your king towards the action.',
        'Play Kf7.',
      ),
      3: paragraphs(
        'White’s rook left a8 anyway, threatening to queen the pawn.',
        'Take the pawn and see what happens.',
        'Play Rxa7.',
      ),
      5: paragraphs('White’s rook checks along the seventh rank, and your rook on a7 is behind your king.', 'Play Ke6.'),
    },
    visuals: {
      1: go('g7', 'f7', { squares: [sq('h8', 'yellow')], note: 'Yellow is h8, which your king stops covering.' }),
      3: go('a1', 'a7'),
      5: go('f7', 'e6', { squares: [sq('a7', 'red')], note: 'Red is your rook, about to be taken.' }),
    },
    completionText: paragraphs(
      'White wins your rook: that was a skewer.',
      'On f7 your king left h8 and h7 to White’s rook.',
      'With the pawn on a7, keep your king on g7 or h7, where it guards those squares.',
    ),
  },
  {
    id: 'vancura-4',
    keyMoves: [3],
    distinctnessNote: 'The fix with the pawn on a7: Kh7 keeps h8 and h7 covered; when White’s king comes to b7, check it, then go back behind the pawn.',
    startFen: PAWN_ON_A7,
    moves: ['g7h7', 'c6b7', 'a1b1', 'b7c7', 'b1a1'],
    coachText: {
      1: paragraphs(
        'Same position.',
        'Keep your king where it covers h8: h7 is just as good as g7.',
        'Play Kh7.',
      ),
      3: paragraphs(
        'White’s king came to b7 to free its rook.',
        'Check it from behind: this is the only drawing move.',
        'Play Rb1+.',
      ),
      5: paragraphs(
        'The king stepped off the b-file.',
        'Go back behind the pawn.',
        'Play Ra1.',
      ),
    },
    visuals: {
      1: go('g7', 'h7', { squares: [sq('h8', 'blue')], note: 'Blue is h8, which your king keeps covered.' }),
      3: go('a1', 'b1'),
      5: go('b1', 'a1', { squares: [sq('a7', 'red')], note: 'Red is the pawn your rook watches from behind.' }),
    },
    refutations: {
      1: {
        g7f7: { text: paragraphs('You tested this already.', 'White’s rook goes to h8, and the skewer wins your rook.'), reply: 'a8h8' },
      },
    },
    completionText: paragraphs(
      'A draw.',
      'White’s king cannot shelter from the checks, and with your king on h7, White’s rook has no trick.',
    ),
  },
  {
    id: 'vancura-5',
    sceneRole: 'experiment',
    distinctnessNote: 'Short side, experiment: with an f-pawn, Ke8 (towards the long side) loses. White’s king reaches f6 and then shelters on f7.',
    startFen: SHORT_SIDE,
    moves: ['f8e8', 'e6f6', 'c8c5', 'a6a8', 'e8d7', 'f6g6', 'c5c1', 'f5f6', 'c1g1', 'g6f7'],
    betterMoves: { 1: { f8g8: keepsNote('Kg8', 'Ke8'), f8g7: keepsNote('Kg7', 'Ke8') } },
    coachText: {
      1: paragraphs(
        'A new position, with an f-pawn.',
        'The pawn splits the board: the short side is the g- and h-files, the long side is the a- to e-files.',
        'Your king has to leave f8. Test the natural move, towards the centre.',
        'Play Ke8.',
      ),
      3: paragraphs('White’s king came to f6, next to its pawn.', 'Attack the pawn.', 'Play Rc5.'),
      5: paragraphs('White’s rook checks, and your king is pushed further away.', 'Play Kd7.'),
      7: paragraphs('White’s king has reached g6.', 'Bring your rook back to check from far away.', 'Play Rc1.'),
      9: paragraphs('The pawn has advanced to f6.', 'Check.', 'Play Rg1+.'),
    },
    visuals: {
      1: go('f8', 'e8', { squares: [sq('g8', 'yellow'), sq('g7', 'yellow')], note: 'Yellow shows the short side, where your king could have gone.' }),
      3: go('c8', 'c5', { squares: [sq('f5', 'red')], note: 'Red is the pawn.' }),
      5: go('e8', 'd7'),
      7: go('c5', 'c1'),
      9: go('c1', 'g1'),
    },
    completionText: paragraphs(
      'White’s king shelters on f7, next to its pawn, and your king is cut off on the long side.',
      'White wins.',
    ),
  },
  {
    id: 'vancura-6',
    practiceEligible: true,
    distinctnessNote: 'Short side, the fix: Kg7, king on the short side; the rook checks from the long side, from a distance, until White’s king leaves the pawn and the rook takes it.',
    startFen: SHORT_SIDE,
    moves: ['f8g7', 'a6a7', 'g7g8', 'e6f6', 'c8c6', 'f6e5', 'c6c5', 'e5d6', 'c5f5'],
    coachText: {
      1: paragraphs(
        'Same position.',
        'Go to the short side: on g7 your king stays next to the queening square.',
        'That leaves the long side free for your rook, which needs room to check from a distance.',
        'Play Kg7.',
      ),
      3: paragraphs('White’s rook checks.', 'Step back to g8, still on the short side.', 'Play Kg8.'),
      5: paragraphs(
        'White’s king came to f6.',
        'Now check from the long side: your rook is far away, so the king cannot come close to it.',
        'Play Rc6+.',
      ),
      7: paragraphs('The king stepped forward to e5.', 'Keep checking.', 'Play Rc5+.'),
      9: paragraphs('White’s king walked away from its pawn to escape the checks.', 'Take the pawn.', 'Play Rxf5.'),
    },
    visuals: {
      1: go('f8', 'g7', { squares: [sq('f8', 'blue')], note: 'Blue is the queening square, which your king stays next to.' }),
      3: go('g7', 'g8'),
      5: go('c8', 'c6'),
      7: go('c6', 'c5'),
      9: go('c5', 'f5'),
    },
    refutations: {
      1: {
        f8e8: { text: paragraphs('You tested this already.', 'White’s king reaches f6 and shelters next to its pawn.'), reply: 'e6f6' },
      },
    },
    completionText: paragraphs(
      'A draw: the pawn is gone.',
      'King on the short side, rook on the long side, checking from a distance.',
    ),
  },
  {
    id: 'vancura-7',
    practiceEligible: true,
    distinctnessNote: 'Real game: Portisch–Gracs, Hungarian Championship 1955. Gracs had gone wrong with Rd3, Portisch let the win slip with Kd5, and Gracs found the Vancura (Rf6) to draw.',
    startFen: PORTISCH_GRACS,
    moves: ['f3f6', 'd5e5', 'f6b6'],
    coachText: {
      1: paragraphs(
        'A real game: Portisch against Gracs, Hungarian Championship 1955. You are Black.',
        'A few moves ago Black put the rook on d3, cutting White’s king off, and that should have lost.',
        'But White’s last move, king to d5, let the win slip.',
        'Now find the Vancura: rook beside the pawn, attacking it from the side.',
        'Play Rf6.',
      ),
      3: paragraphs(
        'White’s king came to e5.',
        'Keep attacking the pawn from the side, as Gracs did.',
        'Play Rb6.',
      ),
    },
    visuals: {
      1: go('f3', 'f6', { squares: [sq('a6', 'red')], note: 'Red is the pawn your rook attacks from the side.' }),
      3: go('f6', 'b6', { squares: [sq('a6', 'red')], note: 'Red is the pawn, still attacked.' }),
    },
    completionText: paragraphs(
      'The game was drawn here.',
      'Rook beside the pawn, king on g7: the Vancura saved half a point, even after a mistake.',
    ),
  },
].map((scene, index, all) => ({
  name: 'Vancura and Short-Side Defence',
  techniqueSummary: SUMMARY,
  learnerSide: 'black',
  sequenceId: 'vancura-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
