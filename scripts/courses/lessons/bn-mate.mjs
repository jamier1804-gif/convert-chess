// Bishop and Knight Mate: the hardest of the basic mates, for the 2000+
// tier. The course follows the same three phases used in established
// instruction: drive the king to an edge, use the W manoeuvre to move it
// from the wrong corner to the bishop-coloured corner, then use the fixed
// mating pattern. A short corner diagnostic comes first, followed immediately
// by the finish, so the long W manoeuvre always has a visible goal:
//   Scene 1: why the apparent finish stalemates in the wrong corner (h8).
//   Scene 2: the finish in the right corner (a8).
//   Scene 3: the W manoeuvre from h8 to b8, ending where Scene 1 starts.
//   Scene 4: the tempting bishop check mid-drive lets the king out.
//   Scene 5: transfer in a real game, Ivanchuk–Morozevich 2011 (dark bishop, a1).
//   Scene 6: real game, Firouzja–Duda 2025 (light bishop, h1), finished past
//            the point where Black resigned.
//
// Designed for ConvertChess and checked with the tablebase: the drive is
// the textbook route, each White move within two plies of the fastest mate,
// with Black taking the most stubborn reply at every step. Every claim is
// checked by scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = squares your pieces take away,
// red = a threat or a square the bishop can never reach, yellow = a square
// to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');
const go = (from, to, extra = {}) => ({ arrows: [{ from, to, color: 'green' }], ...extra });
const sq = (square, color) => ({ square, color });

const SUMMARY = 'Use three phases: box the king onto an edge, use the W manoeuvre to drive it to a corner your bishop controls, then finish with the fixed knight-check and bishop-mate pattern.';
// Black's king in h8, the dark corner a light-squared bishop never reaches.
const ANCHOR = '7k/8/5KB1/6N1/8/8/8/8 w - - 0 1';
// After the drive: Black's king on b8, next to the right corner.
const RIGHT_CORNER = '1k6/8/B2KN3/8/8/8/8/8 w - - 0 1';
// Mid-drive, Black's king on c6 attacking the knight.
const ESCAPE = '8/3N4/2k1K3/8/8/3B4/8/8 w - - 0 1';
// Real games, from the first position where the bishop and knight are on.
const IVANCHUK = '8/8/4K2B/4N3/8/8/8/3k4 w - - 0 1';
const FIROUZJA = '8/8/8/8/3K1N2/3B4/8/3k4 w - - 0 1';

const keepsNote = (san) => paragraphs(`${san} is a good move: it keeps the win.`, 'This example tests Bf7, so play that and see what goes wrong. Play Bf7.');
// Every move that keeps the win in the anchor position, besides the test move.
const ANCHOR_WINS = {
  g5f7: 'Nf7+', g6b1: 'Bb1', g6c2: 'Bc2', g6d3: 'Bd3', g6e4: 'Be4', g6f5: 'Bf5', g5f3: 'Nf3', g5h3: 'Nh3', g5e4: 'Ne4',
  g5e6: 'Ne6', g5h7: 'Nh7', g6h5: 'Bh5', g6e8: 'Be8', f6f5: 'Kf5', f6e5: 'Ke5', f6e6: 'Ke6', f6e7: 'Ke7',
};

const bnMateSceneLibrary = [
  {
    id: 'bn-mate-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: in the corner the bishop cannot reach, taking away the last square with Bf7 is stalemate.',
    startFen: ANCHOR,
    moves: ['g6f7'],
    betterMoves: { 1: Object.fromEntries(Object.entries(ANCHOR_WINS).map(([uci, san]) => [uci, keepsNote(san)])) },
    coachText: {
      1: paragraphs(
        'Welcome to Bishop and Knight Mate. There are three phases: box the king onto an edge, drive it along that edge with the W manoeuvre, then use a fixed mating pattern.',
        'First centralise your king. Use the bishop as a diagonal wall and the knight to plug its gaps; advance only while both pieces stay protected. Do not chase with random checks.',
        'These examples start at the edge. Your bishop moves on light squares, so a8 and h1 are the target corners.',
        'Black is on h8, a dark square: the wrong corner. Your bishop can never check the king there.',
        'Try the apparent finishing move and see the danger.',
        'Play Bf7.',
      ),
    },
    visuals: {
      1: go('g6', 'f7', { squares: [sq('g8', 'yellow'), sq('h8', 'red')], note: 'Yellow is g8, the square you take away. Red is h8, a dark square your bishop can never check on.' }),
    },
    completionText: paragraphs(
      'Stalemate: a draw.',
      'Black’s king has no legal move, but it is not in check.',
      'In the wrong corner your bishop cannot deliver the final check.',
      'The rule is simple: match the corner to the bishop. With this light-squared bishop, aim for a8 or h1.',
    ),
  },
  {
    id: 'bn-mate-2',
    distinctnessNote: 'The right corner: with a light-squared bishop, mate on a8. Protect the bishop with the knight, take a7 and b7 with the king, then knight check and bishop mate.',
    startFen: RIGHT_CORNER,
    moves: ['d6c6', 'b8a7', 'e6c5', 'a7a8', 'c6b6', 'a8b8', 'c5d7', 'b8a8', 'a6b7'],
    coachText: {
      1: paragraphs(
        'Learn the finish before the long drive. Black’s king is beside a8, a light corner your bishop controls.',
        'The final pattern has four jobs: your king seals the nearby squares, your knight protects the bishop, the knight gives the penultimate check, and the bishop gives mate.',
        'Start by bringing your king close enough to build that net.',
        'Play Kc6.',
      ),
      3: paragraphs(
        'Black’s king went to a7, and it attacks your bishop on a6.',
        'Do not rush checks. First make the net safe: from c5 the knight protects the bishop on a6.',
        'Play Nc5.',
      ),
      5: paragraphs(
        'Black’s king is back in the corner.',
        'Now the king does the heavy work. Kb6 controls a7 and b7, leaving Black only b8.',
        'Play Kb6.',
      ),
      7: paragraphs(
        'Black’s king went to b8.',
        'This is the fixed finish: the knight gives the penultimate check and covers b8, forcing the king into a8.',
        'Play Nd7+.',
      ),
      9: paragraphs(
        'Now the bishop gives mate in its own-coloured corner.',
        'The pieces divide the escape squares: king controls a7 and b7, knight controls b8, bishop checks a8.',
        'Play Bb7#.',
      ),
    },
    visuals: {
      1: go('d6', 'c6', { squares: [sq('a8', 'yellow')], note: 'Yellow is a8, the light corner where the mate will happen.' }),
      3: go('e6', 'c5', { squares: [sq('a6', 'blue')], note: 'Blue is your bishop, which the knight will protect from c5.' }),
      5: go('c6', 'b6', { squares: [sq('a7', 'blue'), sq('b7', 'blue')], note: 'Blue shows the squares your king takes away.' }),
      7: go('c5', 'd7', { squares: [sq('b8', 'blue')], note: 'Blue is b8, which the knight covers from d7.' }),
      9: go('a6', 'b7', { squares: [sq('a8', 'red'), sq('b8', 'blue')], note: 'Red is Black’s king. Blue is b8, still covered by your knight.' }),
    },
    completionText: paragraphs(
      'Checkmate in the right corner.',
      'Memorise the order, not just the moves: king builds the cage, knight gives the penultimate check, bishop gives mate.',
      'Every longer line is only a way to reach this pattern.',
    ),
  },
  {
    id: 'bn-mate-3',
    distinctnessNote: 'The drive: from the wrong corner (h8) to b8, next to the right corner. Knight check, bishop to h7, then knight, bishop and king take squares in turn, never giving a pointless check.',
    startFen: ANCHOR,
    moves: [
      'g5f7', 'h8g8', 'g6f5', 'g8f8', 'f5h7', 'f8e8', 'f7e5', 'e8d8', 'f6e6', 'd8c7', 'e5d7', 'c7b7', 'h7d3', 'b7c6', 'd3c4',
      'c6c7', 'c4b5', 'c7d8', 'd7c5', 'd8c7', 'c5a4', 'c7d8', 'e6d6', 'd8c8', 'a4c5', 'c8d8', 'c5e6', 'd8c8', 'b5a6', 'c8b8',
    ],
    coachText: {
      1: paragraphs(
        'Now the main technique: the W manoeuvre. Black has chosen h8, the wrong corner, so you must drive it along the back rank toward a8.',
        'Use one repeatable rhythm: knight takes the next escape square, king follows to hold the ground, bishop closes the diagonal behind them.',
        'The knight traces the W. Its first checkpoint is f7, where it checks and covers h8 so Black cannot retreat.',
        'Play Nf7+.',
      ),
      3: paragraphs(
        'Before the next knight step, close the old corner with the bishop. It is heading for h7, where it will control g8.',
        'Bf5 is the safe route: Bh7 immediately would hang the bishop to the king.',
        'Play Bf5.',
      ),
      5: paragraphs(
        'Now close the gate behind Black.',
        'Bh7 controls g8; your king controls e7 and g7; the knight controls h8. Black is forced toward the correct corner.',
        'Play Bh7.',
      ),
      7: paragraphs(
        'Second W checkpoint: move the knight from f7 to e5.',
        'From e5 it controls d7, preventing the king from escaping off the back rank.',
        'Play Ne5.',
      ),
      9: paragraphs(
        'Now follow the knight with your king—the second part of the rhythm.',
        'Ke6 controls d7 and e7, preserving the wall the knight created.',
        'Play Ke6.',
      ),
      11: paragraphs(
        'Third W checkpoint: Nd7.',
        'It removes b6 and b8, so the king cannot double back toward the wrong corner or escape into the centre.',
        'Play Nd7.',
      ),
      13: paragraphs(
        'The knight has moved the wall; now the bishop must close the light-square exits behind it.',
        'Bd3 covers b5 and a6, light squares the king would use to escape.',
        'Play Bd3.',
      ),
      15: paragraphs(
        'Black’s king went to c6 and attacks your knight, but your king protects it.',
        'From c4 the bishop takes both b5 and d5.',
        'Now Black’s king cannot slip out into the centre.',
        'Play Bc4.',
      ),
      17: paragraphs(
        'Black’s king stepped back to c7.',
        'From b5 the bishop takes c6, and the king’s squares keep shrinking.',
        'Play Bb5.',
      ),
      19: paragraphs(
        'The cage is moving left. Begin the next bend of the W with Nc5.',
        'The target is a4, where the knight will control b6 and stop a central escape.',
        'Play Nc5.',
      ),
      21: paragraphs(
        'Na4 completes this part of the W. The pieces now make one connected fence:',
        'knight controls b6, bishop controls c6, and king controls d6 and d7. Black is confined near a8.',
        'Play Na4.',
      ),
      23: paragraphs(
        'Black’s king went to d8.',
        'Bring your king to d6, right in front of it.',
        'Play Kd6.',
      ),
      25: paragraphs(
        'The king is nearly in the mating zone. Re-route the knight through c5 to e6 for the final steering check.',
        'Play Nc5.',
      ),
      27: paragraphs(
        'Ne6+ is not a random check: it removes d8 and c7 while the bishop removes e8. The only move is toward a8.',
        'Play Ne6+.',
      ),
      29: paragraphs(
        'Ba6+ closes the final diagonal, covering b7 and c8. Black must go to b8.',
        'That reaches the exact finishing position from Example 1.',
        'Play Ba6+.',
      ),
    },
    visuals: {
      1: go('g5', 'f7', { squares: [sq('h8', 'blue')], note: 'Blue is h8, which the knight guards from f7.' }),
      3: go('g6', 'f5', { squares: [sq('h7', 'yellow')], note: 'Yellow is h7, where the bishop is heading.' }),
      5: go('f5', 'h7', { squares: [sq('g8', 'blue'), sq('e8', 'yellow')], note: 'Blue is g8, which the bishop takes. Yellow is e8, the king’s only square.' }),
      7: go('f7', 'e5', { squares: [sq('d7', 'blue')], note: 'Blue is d7, which the knight guards from e5.' }),
      9: go('f6', 'e6', { squares: [sq('d7', 'blue'), sq('e7', 'blue')], note: 'Blue shows the squares your king takes.' }),
      11: go('e5', 'd7', { squares: [sq('b6', 'blue'), sq('b8', 'blue')], note: 'Blue shows the squares the knight takes from d7.' }),
      13: go('h7', 'd3', { squares: [sq('b5', 'blue'), sq('a6', 'blue')], note: 'Blue shows light escape squares the bishop will cover.' }),
      15: go('d3', 'c4', { squares: [sq('b5', 'blue'), sq('d5', 'blue')], note: 'Blue shows the two squares the bishop takes from c4.' }),
      17: go('c4', 'b5', { squares: [sq('c6', 'blue')], note: 'Blue is c6, which the bishop takes from b5.' }),
      19: go('d7', 'c5', { squares: [sq('a4', 'yellow')], note: 'Yellow is a4, where the knight is heading.' }),
      21: go('c5', 'a4', { squares: [sq('b6', 'blue'), sq('c6', 'blue')], note: 'Blue shows b6 (knight) and c6 (bishop), closed to the king.' }),
      23: go('e6', 'd6'),
      25: go('a4', 'c5', { squares: [sq('e6', 'yellow')], note: 'Yellow is e6, where the knight will check from.' }),
      27: go('c5', 'e6', { squares: [sq('c8', 'yellow')], note: 'Yellow is c8, the king’s only square.' }),
      29: go('b5', 'a6', { squares: [sq('b8', 'yellow'), sq('a8', 'red')], note: 'Yellow is b8, the king’s only square. Red is the corner where it will be mated.' }),
    },
    completionText: paragraphs(
      'Black’s king has been driven from h8 all the way to b8.',
      'This is the finishing position from Example 1.',
      'The W is a moving fence: knight leads, king follows, bishop closes the gap. Do not chase with checks; only check when it tightens the fence.',
    ),
  },
  {
    id: 'bn-mate-4',
    distinctnessNote: 'Mid-drive, the tempting bishop check Be4+ lets the king escape to b5: still a win, but the net has to be rebuilt and mate is about twice as far away.',
    startFen: ESCAPE,
    moves: ['d3e4', 'c6b5'],
    coachText: {
      1: paragraphs(
        'Back to the moment Black’s king reached c6 in the drive.',
        'A check looks tempting: it forces the king to move.',
        'Test it and see where the king goes.',
        'Play Be4+.',
      ),
    },
    visuals: {
      1: go('d3', 'e4', { squares: [sq('b5', 'yellow')], note: 'Yellow is b5, the square the bishop stops covering.' }),
    },
    completionText: paragraphs(
      'Black’s king escaped to b5, out of your net.',
      'It is still a win, but you have to build the net again from scratch, and the mate is now about twice as far away.',
      'Do not check for the sake of it: take squares away instead.',
    ),
  },
  {
    id: 'bn-mate-5',
    practiceEligible: true,
    distinctnessNote: 'Real game, the transfer: Ivanchuk–Morozevich, Reggio Emilia 2011. A dark-squared bishop, so the mate comes in a1; Ivanchuk drives the king along the first rank and mates on the board.',
    startFen: IVANCHUK,
    moves: [
      'e6d5', 'd1e2', 'd5e4', 'e2f1', 'e4f3', 'f1g1', 'h6f4', 'g1h1', 'e5d3', 'h1g1', 'd3f2', 'g1f1', 'f4h2', 'f1e1', 'f2e4',
      'e1f1', 'e4d2', 'f1e1', 'f3e3', 'e1d1', 'e3d3', 'd1e1', 'h2g3', 'e1d1', 'd2c4', 'd1c1', 'g3h4', 'c1d1', 'c4b2', 'd1c1',
      'd3c3', 'c1b1', 'c3b3', 'b1c1', 'h4g5', 'c1b1', 'b2c4', 'b1a1', 'g5h6', 'a1b1', 'c4a3', 'b1a1', 'h6g7',
    ],
    coachText: {
      1: paragraphs(
        'A real game: Ivanchuk against Morozevich, Reggio Emilia 2011. You are White.',
        'Your bishop is on dark squares this time, so the right corners are a1 and h8.',
        'Black’s king is already on the first rank. First bring your king over.',
        'Play Kd5.',
      ),
      3: paragraphs('Keep walking towards Black’s king.', 'Play Ke4.'),
      5: paragraphs('From f3 your king takes e2, f2 and g2, so Black’s king stays on the first rank.', 'Play Kf3.'),
      7: paragraphs('Black’s king went to g1.', 'The bishop goes to f4, where it covers h2.', 'Play Bf4.'),
      9: paragraphs('Black’s king hid in h1, a light corner: the wrong one for your bishop.', 'Bring the knight over, heading for f2.', 'Play Nd3.'),
      11: paragraphs('From f2 the knight covers h1, so the king cannot go back into that corner.', 'Play Nf2.'),
      13: paragraphs('Black’s king went to f1.', 'From h2 the bishop takes g1, so the king has to walk towards the queenside.', 'Play Bh2.'),
      15: paragraphs('Black’s king went to e1.', 'The knight goes to e4, where it guards d2.', 'Play Ne4.'),
      17: paragraphs('Black’s king came back to f1.', 'Check from d2: the knight also covers b1 and b3, and the king has to go back to e1.', 'Play Nd2+.'),
      19: paragraphs('Follow with your king: on e3 it takes e2 and f2.', 'Play Ke3.'),
      21: paragraphs('Black’s king went to d1.', 'Keep your king opposite it: on d3 it takes c2, d2 and e2.', 'Play Kd3.'),
      23: paragraphs('Black’s king went back to e1.', 'Check with the bishop from g3, pushing the king towards d1.', 'Play Bg3+.'),
      25: paragraphs('Now the knight heads for b2, where it will cover d1.', 'From c4 it already takes d2 and b2 away.', 'Play Nc4.'),
      27: paragraphs('Black’s king went to c1.', 'A quiet bishop move: from h4 it still covers e1.', 'Play Bh4.'),
      29: paragraphs('Black’s king came back to d1.', 'Check from b2: the knight covers d1, and the bishop covers e1, so the king goes to c1.', 'Play Nb2+.'),
      31: paragraphs('Follow with your king: on c3 it takes c2 and d2, and protects your knight.', 'Play Kc3.'),
      33: paragraphs('Black’s king went to b1.', 'Keep your king opposite it.', 'Play Kb3.'),
      35: paragraphs('Black’s king went back to c1.', 'Check with the bishop from g5, along the diagonal to c1.', 'Play Bg5+.'),
      37: paragraphs('Black’s king went to b1.', 'The knight moves to c4, where it still covers b2.', 'Play Nc4.'),
      39: paragraphs('Black’s king is in the a1 corner, the right one for a dark-squared bishop.', 'Make a waiting move: from h6 the bishop still covers c1.', 'Play Bh6.'),
      41: paragraphs('Black’s king had to come out to b1.', 'Check from a3: the knight covers b1 and sends the king back to a1.', 'Play Na3+.'),
      43: paragraphs('Mate on the long diagonal: your king covers a2 and b2, and the knight covers b1.', 'Play Bg7#.'),
    },
    visuals: {
      1: go('e6', 'd5', { squares: [sq('a1', 'yellow')], note: 'Yellow is a1, a dark corner your bishop controls.' }),
      3: go('d5', 'e4'),
      5: go('e4', 'f3', { squares: [sq('e2', 'blue'), sq('f2', 'blue'), sq('g2', 'blue')], note: 'Blue shows the squares your king takes.' }),
      7: go('h6', 'f4', { squares: [sq('h2', 'blue')], note: 'Blue is h2, which the bishop covers from f4.' }),
      9: go('e5', 'd3', { squares: [sq('f2', 'yellow')], note: 'Yellow is f2, where the knight is heading.' }),
      11: go('d3', 'f2', { squares: [sq('h1', 'blue')], note: 'Blue is h1, which the knight covers from f2.' }),
      13: go('f4', 'h2', { squares: [sq('g1', 'blue')], note: 'Blue is g1, which the bishop takes from h2.' }),
      15: go('f2', 'e4', { squares: [sq('d2', 'blue')], note: 'Blue is d2, which the knight guards from e4.' }),
      17: go('e4', 'd2', { squares: [sq('e1', 'yellow')], note: 'Yellow is e1, the king’s only square.' }),
      19: go('f3', 'e3', { squares: [sq('e2', 'blue'), sq('f2', 'blue')], note: 'Blue shows the squares your king takes.' }),
      21: go('e3', 'd3', { squares: [sq('c2', 'blue'), sq('e2', 'blue')], note: 'Blue shows squares your king takes.' }),
      23: go('h2', 'g3', { squares: [sq('d1', 'yellow')], note: 'Yellow is d1, where the king has to go.' }),
      25: go('d2', 'c4', { squares: [sq('b2', 'yellow')], note: 'Yellow is b2, where the knight is heading.' }),
      27: go('g3', 'h4', { squares: [sq('e1', 'blue')], note: 'Blue is e1, still covered by the bishop.' }),
      29: go('c4', 'b2', { squares: [sq('d1', 'blue'), sq('e1', 'blue')], note: 'Blue shows d1 (knight) and e1 (bishop).' }),
      31: go('d3', 'c3', { squares: [sq('c2', 'blue'), sq('d2', 'blue')], note: 'Blue shows the squares your king takes.' }),
      33: go('c3', 'b3', { squares: [sq('a2', 'blue'), sq('c2', 'blue')], note: 'Blue shows the squares your king takes.' }),
      35: go('h4', 'g5', { squares: [sq('b1', 'yellow')], note: 'Yellow is b1, the king’s only square.' }),
      37: go('b2', 'c4', { squares: [sq('b2', 'blue')], note: 'Blue is b2, which the knight still covers.' }),
      39: go('g5', 'h6', { squares: [sq('c1', 'blue'), sq('a1', 'red')], note: 'Blue is c1, still covered. Red is the mating corner.' }),
      41: go('c4', 'a3', { squares: [sq('b1', 'blue')], note: 'Blue is b1, which the knight covers from a3.' }),
      43: go('h6', 'g7', { squares: [sq('a1', 'red'), sq('b1', 'blue')], note: 'Red is Black’s king. Blue is b1, still covered by the knight.' }),
    },
    completionText: paragraphs(
      'Checkmate, exactly as Ivanchuk played it.',
      'A different bishop and a different corner, but the same method: take squares in turn, walk the king to the bishop’s corner, and finish with a knight check and a bishop mate.',
    ),
  },
  {
    id: 'bn-mate-6',
    practiceEligible: true,
    distinctnessNote: 'Real game: Firouzja–Duda, Sinquefield Cup 2025. Light-squared bishop, so the king is driven to h1; Black resigned after Kg3, and the scene finishes the mate.',
    startFen: FIROUZJA,
    moves: [
      'f4e2', 'd1d2', 'd4e4', 'd2e1', 'e4e3', 'e1f1', 'e2f4', 'f1e1', 'd3c2', 'e1f1', 'c2b3', 'f1e1', 'f4g2', 'e1f1', 'e3f3',
      'f1g1', 'f3g3', 'g1f1', 'b3d1', 'f1g1', 'd1e2', 'g1h1', 'g2f4', 'h1g1', 'f4h3', 'g1h1', 'e2f3',
    ],
    coachText: {
      1: paragraphs(
        'A real game: Firouzja against Duda, Sinquefield Cup 2025. You are White.',
        'Your bishop is on light squares, so the king has to go to a8 or h1. Here h1 is closer.',
        'Start by bringing the knight to e2, where it covers c1 and c3.',
        'Play Ne2.',
      ),
      3: paragraphs('Black’s king went to d2.', 'Your king goes to e4, ready to follow it towards h1.', 'Play Ke4.'),
      5: paragraphs('Black’s king went to e1.', 'On e3 your king takes d2 and f2.', 'Play Ke3.'),
      7: paragraphs('Black’s king went to f1.', 'Move the knight away from e2, and your bishop on d3 gives check.', 'Play Nf4+.'),
      9: paragraphs('Black’s king went back to e1.', 'From c2 the bishop takes d1, so the king cannot run to the queenside.', 'Play Bc2.'),
      11: paragraphs('Black’s king went to f1.', 'A waiting move: from b3 the bishop still covers d1.', 'Play Bb3.'),
      13: paragraphs('Black’s king came back to e1.', 'Check from g2: the king has to go to f1.', 'Play Ng2+.'),
      15: paragraphs('Follow with your king: on f3 it takes e2 and f2, and protects the knight.', 'Play Kf3.'),
      17: paragraphs('Black’s king went to g1.', 'Firouzja played the next move, and Black resigned.', 'On g3 your king takes f2 and h2.', 'Play Kg3.'),
      19: paragraphs('The game ended here, but now finish it the fastest way.', 'Black’s king went to f1. From d1 the bishop takes e2.', 'Play Bd1.'),
      21: paragraphs('Black’s king went to g1.', 'From e2 the bishop takes f1, so the king can only go to h1.', 'Play Be2.'),
      23: paragraphs('Black’s king is in the right corner.', 'The knight heads for h3, where it will check.', 'Play Nf4.'),
      25: paragraphs('Black’s king had to come out to g1.', 'Check from h3: the bishop covers f1, so the king goes back to h1.', 'Play Nh3+.'),
      27: paragraphs('Mate on the long diagonal: your king covers g2 and h2, and the knight covers g1.', 'Play Bf3#.'),
    },
    visuals: {
      1: go('f4', 'e2', { squares: [sq('c1', 'blue'), sq('h1', 'yellow')], note: 'Blue is c1, which the knight covers. Yellow is h1, the light corner where the mate will happen.' }),
      3: go('d4', 'e4'),
      5: go('e4', 'e3', { squares: [sq('d2', 'blue'), sq('f2', 'blue')], note: 'Blue shows the squares your king takes.' }),
      7: { arrows: [{ from: 'e2', to: 'f4', color: 'green' }, { from: 'd3', to: 'f1', color: 'red' }], note: 'Red is the bishop’s check, opened by the knight move.' },
      9: go('d3', 'c2', { squares: [sq('d1', 'blue')], note: 'Blue is d1, which the bishop takes from c2.' }),
      11: go('c2', 'b3', { squares: [sq('d1', 'blue')], note: 'Blue is d1, still covered by the bishop.' }),
      13: go('f4', 'g2', { squares: [sq('f1', 'yellow')], note: 'Yellow is f1, the king’s only square.' }),
      15: go('e3', 'f3', { squares: [sq('e2', 'blue'), sq('f2', 'blue')], note: 'Blue shows the squares your king takes.' }),
      17: go('f3', 'g3', { squares: [sq('f2', 'blue'), sq('h2', 'blue')], note: 'Blue shows the squares your king takes.' }),
      19: go('b3', 'd1', { squares: [sq('e2', 'blue')], note: 'Blue is e2, which the bishop takes from d1.' }),
      21: go('d1', 'e2', { squares: [sq('f1', 'blue')], note: 'Blue is f1, which the bishop takes from e2.' }),
      23: go('g2', 'f4', { squares: [sq('h3', 'yellow')], note: 'Yellow is h3, where the knight will check from.' }),
      25: go('f4', 'h3', { squares: [sq('f1', 'blue')], note: 'Blue is f1, still covered by the bishop.' }),
      27: go('e2', 'f3', { squares: [sq('h1', 'red'), sq('g1', 'blue')], note: 'Red is Black’s king. Blue is g1, covered by the knight.' }),
    },
    completionText: paragraphs(
      'Checkmate in the light corner.',
      'Firouzja’s method was the one you learned: wall the king in, walk it to the bishop’s corner, then knight check and bishop mate.',
      'With a bishop and a knight, always ask first: which corner does my bishop control?',
    ),
  },
];

export const bnMateScenes = bnMateSceneLibrary.map((scene, index, all) => ({
    name: 'Bishop and Knight Mate',
    techniqueSummary: SUMMARY,
    learnerSide: 'white',
    sequenceId: 'bn-mate-1',
    sequenceIndex: index + 1,
    sequenceCount: all.length,
    ...scene,
}));
