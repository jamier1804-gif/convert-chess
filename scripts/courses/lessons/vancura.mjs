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

const SUMMARY = 'Use two checklists: in the Vancura, attack a sixth-rank rook pawn from the side and check the king laterally; against other pawns, put your king on the short side and your rook on the long side with checking distance.';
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
        'Welcome to the Vancura and Short-Side Defence. Vancura applies when a rook pawn is on the sixth rank, its rook is trapped in front, and your king is near the far corner.',
        'Use this loop: attack the pawn sideways; when the king approaches, check it laterally; when the king retreats, attack the pawn again.',
        'Rf6 attacks a6, chaining White’s rook to a8. Your king stays safely on g7, outside the checking lane.',
        'Play Rf6.',
      ),
      3: paragraphs(
        'White’s king approached and now protects a6, so White’s rook is nearly free to move.',
        'That is your signal to check laterally. Rf5+ drives the king away before it can find shelter. It is the only drawing move.',
        'Play Rf5+.',
      ),
      5: paragraphs(
        'The king advanced again, so repeat the loop: another side check before it reaches a7.',
        'Play Rf6+.',
      ),
      7: paragraphs(
        'White’s king reached b7, one move from freeing its rook. Change ranks and check before it can settle.',
        'Play Rf7+.',
      ),
      9: paragraphs(
        'The king returned to the sixth rank. Check again; your rook also returns to attacking a6.',
        'Play Rf6+.',
      ),
      11: paragraphs(
        'White’s king has left the pawn to escape the checks. With no immediate threat, keep your king beside the corner and wait.',
        'Play Kh7.',
      ),
      13: paragraphs(
        'White’s king is attacking your rook. Slide along the sixth rank, preserving the sideways attack on a6.',
        'Play Rb6.',
      ),
      15: paragraphs(
        'The pawn reached a7, so the position changes. Side attack first; behind the pawn now.',
        'Ra6 freezes White’s rook on a8 because moving it would lose the pawn.',
        'Play Ra6.',
      ),
      17: paragraphs(
        'White’s king is coming for your rook. Retreat down the a-file, staying behind the pawn and outside the king’s reach.',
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
      'Drawn. Remember the decision tree:',
      'Pawn on a6: attack from the side. King approaches: check laterally. King attacks your rook: slide along the sixth. Pawn reaches a7: get behind it.',
      'Keep your king on g7 or h7 throughout.',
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
        'This is the Vancura transition: once the pawn reaches a7, stop attacking sideways and put the rook behind it.',
        'White’s rook is stuck on a8; if it moves, your rook takes the pawn.',
        'Your king must remain on g7 or h7. From there it guards the h-file entry squares and stops White’s rook escaping with tempo.',
        'Play Kh7.',
      ),
      3: paragraphs(
        'White’s king reached b7 to guard the pawn and free its rook.',
        'Check from behind before the king settles. This is the only drawing move.',
        'Play Rb1+.',
      ),
      5: paragraphs(
        'The check drove the king off the b-file. Return behind the pawn immediately.',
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
      'The new loop is: king approaches b7, check from behind; king leaves, return behind a7.',
      'Your king never leaves g7 and h7 because it must guard against the rook skewer.',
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
        'This is not Vancura: the pawn is an f-pawn, not a rook pawn. Use the general short-side defence instead.',
        'The pawn divides the board. Here g- and h-files are the short side; a- through e-files are the long side.',
        'Put the king on the short side and leave the long side for your rook. The rook needs distance for lateral checks—ideally three files from the pawn.',
        'Play Kg7.',
      ),
      3: paragraphs('White’s rook checks. Stay on the short side and remain close to f8, the promotion square.', 'Play Kg8.'),
      5: paragraphs(
        'White’s king reached f6. Now use the long side you kept clear.',
        'Rc6+ checks from three files away. If the king chases your rook, it must abandon the pawn.',
        'Play Rc6+.',
      ),
      7: paragraphs('The king stepped toward your rook, but that leaves the pawn behind. Keep checking from the long side.', 'Play Rc5+.'),
      9: paragraphs(
        'The checks forced White’s king away from the pawn. That is the whole purpose of checking distance.',
        'Now the pawn is unprotected.',
        'Play Rxf5.',
      ),
    },
    visuals: {
      1: go('f8', 'g7', { squares: [sq('h7', 'blue'), sq('c8', 'yellow'), sq('f8', 'red')], note: 'Blue marks the short side for the king. Yellow marks the long-side rook. Red is the promotion square.' }),
      3: go('g7', 'g8'),
      5: go('c8', 'c6', { squares: [sq('f5', 'red')], note: 'The rook checks from the long side, three files from the pawn.' }),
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
      'King short, rook long, check from a distance. If the attacking king chases the rook, take the abandoned pawn.',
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
        'Test the common mistake: putting the king on the long side, where your rook needs checking space.',
        'Play Ke8.',
      ),
      3: paragraphs('White’s king came to f6, next to its pawn.', 'Attack the pawn.', 'Play Rc5.'),
      5: paragraphs('White’s rook checks, and your king is pushed further from the pawn.', 'Play Kd7.'),
      7: paragraphs(
        'White’s king has reached g6, guarding the pawn.',
        'Your king occupied the long side, so the rook never had enough lateral checking distance.',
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
        'Check the conditions: rook pawn on a6, White’s rook in front on a8, and your king safe on g7. That is the Vancura trigger.',
        'Attack the pawn from the side, as Gracs did.',
        'Play Rf6.',
      ),
      3: paragraphs(
        'White’s king came to e5 to attack your rook.',
        'Follow the checklist: slide along the sixth rank, away from the king, while preserving the sideways attack on a6.',
        'Play Rb6.',
      ),
    },
    visuals: {
      1: go('f3', 'f6', { squares: [sq('a6', 'red'), sq('g7', 'blue')], note: 'Red is the pawn your rook attacks from the side. Blue is your king’s post.' }),
      3: go('f6', 'b6', { squares: [sq('a6', 'red')], note: 'Red is the pawn, still attacked.' }),
    },
    completionText: paragraphs(
      'The game was drawn here.',
      'The position matched the checklist, so the defence was findable: side attack, safe king, lateral checking distance.',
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
