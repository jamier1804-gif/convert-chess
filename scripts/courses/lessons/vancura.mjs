// The Vancura and Short-Side Defence: rook-endgame defence beyond Philidor,
// for the 2000+ tier. You are Black, defending rook against rook and pawn.
// Each rule is taught first, then the common mistake that it prevents.
//   Scene 1: the Vancura. Rook beside the pawn, checks from the side, slide
//            away from the king, get behind the pawn when it reaches a7.
//   Scene 2: the mistake. The "rook behind the passed pawn" rule fails here:
//            White's king walks out of the checks to a7.
//   Scene 3: the pawn on a7: rook behind it, king on h7, check when White's
//            king comes up.
//   Scene 4: the mistake. Kf7 leaves h7 and h8, and the rook skewer wins.
//   Scene 5: an f-pawn: king to the short side, rook checks from the long
//            side.
//   Scene 6: the mistake. The king steps to the long side and White wins.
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
    keyMoves: [3, 5, 7, 9],
    distinctnessNote: 'The Vancura: Rf6 attacks the pawn from the side; every time White’s king comes to protect it the only drawing move is a check from the side, when it attacks the rook the rook slides along the sixth, and when the pawn reaches a7 the rook goes behind it.',
    startFen: VANCURA,
    moves: ['f1f6', 'b4b5', 'f6f5', 'b5b6', 'f5f6', 'b6b7', 'f6f7', 'b7c6', 'f7f6', 'c6d5', 'g7h7', 'd5e5', 'f6b6', 'a6a7', 'b6a6', 'e5d5', 'a6a1'],
    coachText: {
      1: paragraphs(
        'Welcome to the Vancura and Short-Side Defence: how to hold rook endings a pawn down when Philidor is not enough.',
        'You are Black, and White wants to push the a-pawn to a8.',
        'White’s rook stands in front of its pawn, so the pawn cannot move until that rook gets out of the way.',
        'The Vancura has two parts: your rook beside the pawn, and your king on g7.',
        'From f6 your rook attacks the pawn from the side, so White’s rook has to stay on a8 to guard it.',
        'Your king stays on g7, next to the corner, and does nothing else.',
        'Play Rf6.',
      ),
      3: paragraphs(
        'White’s king came to b5, and now it guards the pawn.',
        'That frees White’s rook: it can leave a8, because your rook can no longer take the pawn.',
        'So drive the king away from the pawn with a check from the side.',
        'This is the only move that draws.',
        'Play Rf5+.',
      ),
      5: paragraphs(
        'The king stepped to b6, still next to its pawn.',
        'Check it again from the side, the only drawing move.',
        'Play Rf6+.',
      ),
      7: paragraphs(
        'White’s king went to b7, looking for shelter.',
        'A side check reaches it there too: check along the seventh rank.',
        'Play Rf7+.',
      ),
      9: paragraphs(
        'The king came back to the sixth rank.',
        'Check it again, and your rook is back attacking the pawn.',
        'Play Rf6+.',
      ),
      11: paragraphs(
        'White’s king has walked away from its pawn to escape the checks.',
        'There is nothing to check now, so just wait.',
        'Your king shuffles between g7 and h7, staying next to the corner.',
        'Play Kh7.',
      ),
      13: paragraphs(
        'White’s king came to e5 to attack your rook.',
        'Slide your rook along the sixth rank, away from the king.',
        'On b6 it still attacks the pawn from the side.',
        'Play Rb6.',
      ),
      15: paragraphs(
        'White pushed the pawn to a7.',
        'Now your rook goes behind it.',
        'White’s rook is stuck on a8: if it moves, your rook takes the pawn.',
        'Play Ra6.',
      ),
      17: paragraphs(
        'White’s king is heading for b5, to attack your rook.',
        'Drop back down the a-file: still behind the pawn, but far out of the king’s reach.',
        'Play Ra1.',
      ),
    },
    visuals: {
      1: go('f1', 'f6', { squares: [sq('a6', 'red'), sq('g7', 'blue')], note: 'Red is the pawn your rook attacks from the side. Blue is your king’s post.' }),
      3: go('f6', 'f5', { squares: [sq('a6', 'red')], note: 'Red is the pawn, now guarded by White’s king.' }),
      5: go('f5', 'f6'),
      7: go('f6', 'f7'),
      9: go('f7', 'f6', { squares: [sq('a6', 'red')], note: 'Red is the pawn, attacked again.' }),
      11: go('g7', 'h7', { squares: [sq('h8', 'blue')], note: 'Blue is the corner your king stays next to.' }),
      13: go('f6', 'b6', { squares: [sq('a6', 'red')], note: 'Red is the pawn, still attacked.' }),
      15: go('b6', 'a6', { squares: [sq('a7', 'red')], note: 'Red is the pawn, now watched from behind.' }),
      17: go('a6', 'a1', { squares: [sq('b5', 'yellow')], note: 'Yellow is b5, where White’s king wanted to attack your rook.' }),
    },
    refutations: {
      1: {
        f1a1: {
          text: paragraphs(
            'Rooks usually belong behind passed pawns, but not here.',
            'From behind, your rook can only check from the back, and White’s king walks up and hides on a7.',
            'The next example shows it.',
          ),
          reply: 'b4b5',
        },
      },
    },
    completionText: paragraphs(
      'A draw: White has tried everything, and the pawn is stuck.',
      'Your checks never run out, because White’s king has nowhere to hide from a check from the side.',
      'If the king goes to the pawn, check it; if it comes for your rook, slide away along the sixth rank; if the pawn goes to a7, get behind it, far from the king.',
      'If the king then comes to guard the pawn, you check it from behind: example 3 shows how.',
      'Rook beside the pawn, king on g7: that is the Vancura.',
    ),
  },
  {
    id: 'vancura-2',
    sceneRole: 'experiment',
    distinctnessNote: 'The mistake: the rule "rook behind the passed pawn" with Ra1 loses here. The checks run out and White’s king hides on a7.',
    startFen: VANCURA,
    moves: ['f1a1', 'b4b5', 'a1b1', 'b5a5', 'b1a1', 'a5b6', 'a1b1', 'b6a7'],
    betterMoves: { 1: { f1f6: keepsNote('Rf6', 'Ra1'), f1f4: keepsNote('Rf4+', 'Ra1') } },
    coachText: {
      1: paragraphs(
        'Same position.',
        'Most rook endings follow one rule: put your rook behind the passed pawn.',
        'Test that rule here, so you see why the Vancura is needed.',
        'Play Ra1.',
      ),
      3: paragraphs(
        'White’s king walks up to its pawn.',
        'Your rook can only check it from behind now.',
        'Play Rb1+.',
      ),
      5: paragraphs('The king simply stepped onto the a-file.', 'Check again.', 'Play Ra1+.'),
      7: paragraphs(
        'The king keeps coming, one step closer to a7 each time.',
        'Play Rb1+.',
      ),
    },
    visuals: {
      1: go('f1', 'a1', { squares: [sq('a6', 'red')], note: 'Red is White’s passed pawn.' }),
      3: go('a1', 'b1'),
      5: go('b1', 'a1'),
      7: go('a1', 'b1', { squares: [sq('a7', 'red')], note: 'Red is a7, where White’s king will hide.' }),
    },
    completionText: paragraphs(
      'White’s king has hidden on a7, in front of its own pawn, where checks from behind cannot reach it.',
      'Next White’s rook gets out of the way, and the pawn marches on: White wins.',
      'Against a rook’s pawn, your rook goes beside the pawn, not behind it.',
    ),
  },
  {
    id: 'vancura-3',
    keyMoves: [3],
    distinctnessNote: 'With the pawn on a7: the rook stays behind it and Kh7 keeps h8 and h7 covered; when White’s king comes to b7, check it, then go back behind the pawn.',
    startFen: PAWN_ON_A7,
    moves: ['g7h7', 'c6b7', 'a1b1', 'b7c7', 'b1a1'],
    coachText: {
      1: paragraphs(
        'The pawn on a7 again, but this time White’s king is close, on c6.',
        'Your rook belongs behind the pawn, because White’s rook is stuck on a8, in front of its own pawn.',
        'If White’s rook moves, your rook takes the pawn.',
        'White has one trick: rook to h8, and if you take the pawn, a check on h7 hits your king and the rook behind it.',
        'Your king stops that trick by guarding h7 and h8, so it only ever moves between g7 and h7.',
        'Play Kh7.',
      ),
      3: paragraphs(
        'White’s king came to b7, so that it can guard the pawn and free its rook.',
        'Check it from behind before it settles there: this is the only drawing move.',
        'Play Rb1+.',
      ),
      5: paragraphs(
        'The king stepped off the b-file.',
        'Go straight back behind the pawn.',
        'Play Ra1.',
      ),
    },
    visuals: {
      1: go('g7', 'h7', { squares: [sq('h8', 'blue'), sq('a7', 'red')], note: 'Blue is h8, which your king keeps covered. Red is the pawn your rook watches from behind.' }),
      3: go('a1', 'b1'),
      5: go('b1', 'a1', { squares: [sq('a7', 'red')], note: 'Red is the pawn your rook watches from behind.' }),
    },
    refutations: {
      1: {
        g7f7: {
          text: paragraphs(
            'Your king has stopped guarding h7 and h8.',
            'White’s rook goes to h8, and if you take the pawn, a check on h7 skewers your king and rook.',
            'The next example shows it.',
          ),
          reply: 'a8h8',
        },
      },
    },
    completionText: paragraphs(
      'A draw.',
      'When White’s king comes close to the pawn, check it; when it steps away, go back behind the pawn.',
      'Your king never leaves g7 and h7.',
    ),
  },
  {
    id: 'vancura-4',
    sceneRole: 'experiment',
    distinctnessNote: 'The mistake: with the pawn on a7 and Black’s rook behind it, the natural Kf7 loses to Rh8, and taking the pawn runs into the skewer Rh7+.',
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
        'Same position.',
        'Test the natural move: bring your king towards the centre.',
        'Play Kf7.',
      ),
      3: paragraphs(
        'White’s rook left a8, because your king no longer guards h8.',
        'The pawn is about to queen, so you have to take it.',
        'Play Rxa7.',
      ),
      5: paragraphs(
        'White’s rook checks along the seventh rank, and your rook on a7 is behind your king.',
        'Play Ke6.',
      ),
    },
    visuals: {
      1: go('g7', 'f7', { squares: [sq('h8', 'yellow')], note: 'Yellow is h8, which your king stops covering.' }),
      3: go('a1', 'a7'),
      5: go('f7', 'e6', { squares: [sq('a7', 'red')], note: 'Red is your rook, about to be taken.' }),
    },
    completionText: paragraphs(
      'White wins your rook: that was a skewer.',
      'On f7 your king left h8 and h7 to White’s rook.',
      'With the pawn on the seventh rank, keep your king on g7 or h7.',
    ),
  },
  {
    id: 'vancura-5',
    practiceEligible: true,
    distinctnessNote: 'Short side: Kg7, king on the short side; the rook checks from the long side, from a distance, until White’s king leaves the pawn and the rook takes it.',
    startFen: SHORT_SIDE,
    moves: ['f8g7', 'a6a7', 'g7g8', 'e6f6', 'c8c6', 'f6e5', 'c6c5', 'e5d6', 'c5f5'],
    coachText: {
      1: paragraphs(
        'A new position, with an f-pawn, and your king has to leave f8.',
        'The pawn splits the board in two: the short side is the g- and h-files, the long side is the a- to e-files.',
        'Your king goes to the short side, where it stays next to the queening square.',
        'That leaves the long side free for your rook, which needs room to check from far away.',
        'Play Kg7.',
      ),
      3: paragraphs('White’s rook checks.', 'Step back to g8, still on the short side.', 'Play Kg8.'),
      5: paragraphs(
        'White’s king came to f6.',
        'Now check it from the side, from the long side of the board.',
        'Your rook is three files away from the pawn, so the king cannot walk up to it to stop the checks.',
        'Play Rc6+.',
      ),
      7: paragraphs('The king stepped forward to e5.', 'Keep checking from the side.', 'Play Rc5+.'),
      9: paragraphs(
        'To escape the checks, White’s king walked away from its pawn.',
        'Now nothing guards it.',
        'Play Rxf5.',
      ),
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
        f8e8: {
          text: paragraphs(
            'That is the long side, where your rook needs room to check.',
            'White’s king reaches f6 and shelters next to its pawn.',
            'The next example shows it.',
          ),
          reply: 'e6f6',
        },
      },
    },
    completionText: paragraphs(
      'A draw: the pawn is gone.',
      'Your king guarded the short side, and your rook had the whole long side to check from.',
      'King to the short side, rook to the long side.',
    ),
  },
  {
    id: 'vancura-6',
    sceneRole: 'experiment',
    distinctnessNote: 'The mistake: with an f-pawn, Ke8 (towards the long side) loses. White’s king reaches f6 and then shelters on f7.',
    startFen: SHORT_SIDE,
    moves: ['f8e8', 'e6f6', 'c8c5', 'a6a8', 'e8d7', 'f6g6', 'c5c1', 'f5f6', 'c1g1', 'g6f7'],
    betterMoves: { 1: { f8g8: keepsNote('Kg8', 'Ke8'), f8g7: keepsNote('Kg7', 'Ke8') } },
    coachText: {
      1: paragraphs(
        'Same position.',
        'Test the natural-looking move: king towards the centre, onto the long side.',
        'Play Ke8.',
      ),
      3: paragraphs('White’s king came to f6, next to its pawn.', 'Attack the pawn.', 'Play Rc5.'),
      5: paragraphs('White’s rook checks, and your king is pushed further from the pawn.', 'Play Kd7.'),
      7: paragraphs(
        'White’s king has reached g6, guarding the pawn.',
        'Your king is on the long side, so your rook has no room left to check from the side.',
        'Try checking from behind instead.',
        'Play Rc1.',
      ),
      9: paragraphs('The pawn has advanced to f6.', 'Check.', 'Play Rg1+.'),
    },
    visuals: {
      1: go('f8', 'e8', { squares: [sq('g8', 'yellow'), sq('g7', 'yellow')], note: 'Yellow shows the short side, where your king should go.' }),
      3: go('c8', 'c5', { squares: [sq('f5', 'red')], note: 'Red is the pawn.' }),
      5: go('e8', 'd7'),
      7: go('c5', 'c1'),
      9: go('c1', 'g1'),
    },
    completionText: paragraphs(
      'White’s king shelters on f7, next to its pawn, and the checks have run out.',
      'Your king stood on the long side, exactly where your rook needed room.',
      'White wins.',
      'Against a pawn in the middle of the board, your king goes to the short side.',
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
        'Find the Vancura: rook beside the pawn, attacking it from the side, with your king already on g7.',
        'Play Rf6.',
      ),
      3: paragraphs(
        'White’s king came to e5 to attack your rook.',
        'Slide it along the sixth rank, away from the king.',
        'On b6 it still attacks the pawn from the side, as Gracs played.',
        'Play Rb6.',
      ),
    },
    visuals: {
      1: go('f3', 'f6', { squares: [sq('a6', 'red'), sq('g7', 'blue')], note: 'Red is the pawn your rook attacks from the side. Blue is your king’s post.' }),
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
