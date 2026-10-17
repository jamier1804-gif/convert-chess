// Connected Passed Pawns: passed pawns on adjacent files protect one another,
// even with their king far away, which frees the king for other jobs.
//
// Follows a video lesson, as supplied by the course author. Example 1
// (f4/g5): taking f4 lets g5 run; staying in the square lets White's king
// walk up. Example 2: the pawns defend themselves while the king takes a7.
// Example 3: connected passers on both sides, a draw. Example 4: the
// rook-pawn stalemate trap and the h8=Q+ sacrifice. Example 5: a mating net.
// Example 6: against a bishop, push the pawn it cannot blockade. Example 7:
// two pawns on the sixth beat a rook. Last: the real game Janata–Smyslov
// 1968. Every claim is checked by scripts/courses/lib/verifyLesson.mjs.
//
// Corrections to the source, both made with the tablebase: Example 4 starts
// with Black's king on g7 (from h6 none of the demonstrated moves is legal),
// and Example 5 plays 2.Kf7 (the source's 2.h7 Kh8 cannot happen, since
// Black's king is already on h8, and 2.h7 loses).
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Connected passed pawns protect each other: the rear pawn cannot be taken without letting the front one run, so your king is free for other jobs.';
const STALEMATE_TRAP = '8/6kP/6P1/4K3/8/8/8/8 w - - 0 1';
const BISHOP = '2b5/8/8/1PP5/7k/8/7K/8 w - - 0 1';

export const connectedPassedPawnScenes = [
  {
    id: 'connected-pawns-1',
    distinctnessNote: 'Example 1: f4 protects g5, and g5 protects f4 indirectly. Black took f4, so g5 runs and queens: Black’s king is outside its square.',
    startFen: '8/8/8/6P1/5k2/8/8/K7 w - - 0 2',
    moves: ['g5g6', 'f4e5', 'g6g7', 'e5f6', 'g7g8q'],
    coachText: {
      1: paragraphs('Welcome to Connected Passed Pawns: pawns on neighbouring files that protect each other.', 'Their great strength is that they protect each other, even when their king is far away.', 'Your f4 pawn protected g5 directly, and g5 protected f4 in a different way: if Black takes f4, g5 runs.', 'Black took f4 anyway, and now its king is behind your g-pawn and outside its square. You are White.', 'Play g6.'),
      3: paragraphs(
        'Black’s king is behind your g-pawn and cannot catch it.',
        'Push again.',
        'Play g7.',
      ),
      5: paragraphs(
        'Black’s king is one step too late.',
        'Promote.',
        'Play g8=Q.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'g5', to: 'g6', color: 'green' }, { from: 'g6', to: 'g8', color: 'blue' }], note: 'Blue is the pawn’s road. Black’s king cannot catch it.' },
      3: { arrows: [{ from: 'g6', to: 'g7', color: 'green' }], squares: [{ square: 'g8', color: 'yellow' }], note: 'Yellow is the promotion square.' },
      5: { arrows: [{ from: 'g7', to: 'g8', color: 'green' }] },
    },
    completionText: paragraphs('You win.', 'The rear pawn was untouchable: taking it let the front pawn run.', 'Before rushing your king over, check whether one pawn already makes the other untouchable.'),
  },
  {
    id: 'connected-pawns-2',
    distinctnessNote: 'Example 1, the better defence: Black stays in the square, but cannot take either pawn, so White’s king walks all the way up and the pawns queen.',
    startFen: '8/8/6k1/6P1/5P2/8/8/K7 w - - 1 2',
    moves: ['a1b2', 'g6f5', 'b2c3', 'f5g6', 'c3d4', 'g6f5', 'd4d5', 'f5g6', 'd5e6', 'g6g7', 'f4f5', 'g7h7', 'f5f6', 'h7g6', 'f6f7', 'g6g7', 'e6e7', 'g7g6', 'f7f8q'],
    coachText: {
      1: paragraphs('Same position, but this time Black stayed in the square of the pawns.', 'Black still cannot take f4, because g5 would run.', 'So do not waste time defending your pawns with the king: they defend themselves. Bring your king up.', 'Play Kb2.'),
      3: paragraphs('Black can only shuffle between f5 and g6.', 'Keep coming.', 'Play Kc3.'),
      5: paragraphs(
        'Black’s king is back on g6, in front of your pawns.',
        'Keep bringing your king.',
        'Play Kd4.',
      ),
      7: paragraphs(
        'Black’s king attacks f4 again, but it still cannot take it.',
        'Play Kd5.',
      ),
      9: paragraphs('Your king joins the pawns.', 'Play Ke6.'),
      11: paragraphs('Now the pawns can advance with your king beside them.', 'Play f5.'),
      13: paragraphs(
        'Your king on e6 supports the pawns.',
        'Keep pushing.',
        'Play f6.',
      ),
      15: paragraphs(
        'Push again: on f7 the pawn is protected by your king.',
        'Play f7.',
      ),
      17: paragraphs(
        'Black’s king attacks your f7 pawn.',
        'From e7 your king protects it and guards f8.',
        'Play Ke7.',
      ),
      19: paragraphs(
        'Black’s king could not stop it.',
        'Promote.',
        'Play f8=Q.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'a1', to: 'b2', color: 'green' }, { from: 'b2', to: 'e5', color: 'blue' }], note: 'Blue is your king’s road to the pawns.' },
      3: { arrows: [{ from: 'b2', to: 'c3', color: 'green' }] },
      5: { arrows: [{ from: 'c3', to: 'd4', color: 'green' }] },
      7: { arrows: [{ from: 'd4', to: 'd5', color: 'green' }] },
      9: { arrows: [{ from: 'd5', to: 'e6', color: 'green' }] },
      11: { arrows: [{ from: 'f4', to: 'f5', color: 'green' }] },
      13: { arrows: [{ from: 'f5', to: 'f6', color: 'green' }] },
      15: { arrows: [{ from: 'f6', to: 'f7', color: 'green' }] },
      17: { arrows: [{ from: 'e6', to: 'e7', color: 'green' }], squares: [{ square: 'f8', color: 'blue' }], note: 'Blue is the queening square your king covers.' },
      19: { arrows: [{ from: 'f7', to: 'f8', color: 'green' }] },
    },
    completionText: paragraphs('You win.', 'Do not waste moves defending an untouchable pawn with your king.'),
  },
  {
    id: 'connected-pawns-3',
    practiceEligible: true,
    distinctnessNote: 'Example 2: Black also has an a-pawn, but still cannot take the connected pawns. White’s king leaves them, takes a7, walks back and queens.',
    startFen: '8/p7/8/5kP1/5P2/2K5/8/8 w - - 0 1',
    moves: ['c3b4', 'f5g6', 'b4a5', 'g6f5', 'a5a6', 'f5e6', 'a6a7', 'e6f5', 'a7b6', 'f5g6', 'b6c5', 'g6f5', 'c5d5', 'f5g6', 'd5e6', 'g6g7', 'f4f5', 'g7h7', 'f5f6', 'h7g6', 'f6f7', 'g6g7', 'e6e7', 'g7g6', 'f7f8q'],
    coachText: {
      1: paragraphs('A new position. Black has a passed a-pawn of its own.', 'Black’s king still cannot take your connected pawns safely, so they defend themselves.', 'That frees your king for another job: go and take a7 first.', 'Play Kb4.'),
      3: paragraphs('Keep going. Black’s king cannot leave your pawns alone, and cannot take them either.', 'Play Ka5.'),
      5: paragraphs(
        'Black’s king is shuffling beside your pawns.',
        'Keep going toward a7.',
        'Play Ka6.',
      ),
      7: paragraphs('Take it.', 'Play Kxa7.'),
      9: paragraphs('Black’s only passer is gone. Now walk back to your pawns.', 'Play Kb6.'),
      11: paragraphs(
        'Walk back to your pawns.',
        'Play Kc5.',
      ),
      13: paragraphs(
        'Black’s king still cannot take f4.',
        'Play Kd5.',
      ),
      15: paragraphs('Your king joins the pawns.', 'Play Ke6.'),
      17: paragraphs('Now push.', 'Play f5.'),
      19: paragraphs('Keep pushing.', 'Play f6.'),
      21: paragraphs(
        'Push again: on f7 the pawn is protected by your king.',
        'Play f7.',
      ),
      23: paragraphs(
        'Black’s king attacks your f7 pawn.',
        'From e7 your king protects it and guards f8.',
        'Play Ke7.',
      ),
      25: paragraphs(
        'Black’s king could not stop it.',
        'Promote.',
        'Play f8=Q.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'c3', to: 'b4', color: 'green' }, { from: 'b4', to: 'a6', color: 'blue' }], note: 'Blue is your king’s road to the a-pawn.' },
      3: { arrows: [{ from: 'b4', to: 'a5', color: 'green' }] },
      5: { arrows: [{ from: 'a5', to: 'a6', color: 'green' }] },
      7: { arrows: [{ from: 'a6', to: 'a7', color: 'green' }] },
      9: { arrows: [{ from: 'a7', to: 'b6', color: 'green' }, { from: 'b6', to: 'e6', color: 'blue' }], note: 'Blue is your road back to the pawns.' },
      11: { arrows: [{ from: 'b6', to: 'c5', color: 'green' }] },
      13: { arrows: [{ from: 'c5', to: 'd5', color: 'green' }] },
      15: { arrows: [{ from: 'd5', to: 'e6', color: 'green' }] },
      17: { arrows: [{ from: 'f4', to: 'f5', color: 'green' }] },
      19: { arrows: [{ from: 'f5', to: 'f6', color: 'green' }] },
      21: { arrows: [{ from: 'f6', to: 'f7', color: 'green' }] },
      23: { arrows: [{ from: 'e6', to: 'e7', color: 'green' }], squares: [{ square: 'f8', color: 'blue' }], note: 'Blue is the queening square your king covers.' },
      25: { arrows: [{ from: 'f7', to: 'f8', color: 'green' }] },
    },
    completionText: paragraphs('You win.', 'Two connected passers guard each other, so your king is free to do something else.'),
  },
  {
    id: 'connected-pawns-4',
    distinctnessNote: 'Example 3: both sides have connected passers. Neither king can take a front pawn without releasing its partner, so both shuffle: a draw.',
    startFen: '8/8/8/1p3kP1/2p2P2/2K5/8/8 w - - 0 1',
    moves: ['c3b4', 'f5g6', 'b4c3', 'g6f5'],
    coachText: {
      1: paragraphs('A new position: now Black has connected passers too.', 'Your king cannot take the front black pawn without releasing its partner, and Black’s king has the same problem with yours.', 'Play Kb4.'),
      3: paragraphs('Black shuffles too.', 'Neither side can make progress.', 'Play Kc3.'),
    },
    visuals: {
      1: { arrows: [{ from: 'c3', to: 'b4', color: 'green' }] },
      3: { arrows: [{ from: 'b4', to: 'c3', color: 'green' }] },
    },
    completionText: paragraphs('A draw.', 'With connected passers on both sides, both kings are tied to the enemy pawns and just shuffle.'),
  },
  {
    id: 'connected-pawns-5',
    sceneRole: 'experiment',
    distinctnessNote: 'Example 4, experiment: the natural king approach Ke6, ...Kh8, Kf7 stalemates Black.',
    startFen: STALEMATE_TRAP,
    moves: ['e5e6', 'g7h8', 'e6f7'],
    betterMoves: {
      3: {
        e6d5: paragraphs('Kd5 is a good move: it keeps the win.', 'First, test Kf7 and see what goes wrong. Play Kf7.'),
        e6d6: paragraphs('Kd6 is a good move: it keeps the win.', 'First, test Kf7 and see what goes wrong. Play Kf7.'),
        e6d7: paragraphs('Kd7 is a good move: it keeps the win.', 'First, test Kf7 and see what goes wrong. Play Kf7.'),
        e6e5: paragraphs('Ke5 is a good move: it keeps the win.', 'First, test Kf7 and see what goes wrong. Play Kf7.'),
        e6e7: paragraphs('Ke7 is a good move: it keeps the win.', 'First, test Kf7 and see what goes wrong. Play Kf7.'),
        e6f5: paragraphs('Kf5 is a good move: it keeps the win.', 'First, test Kf7 and see what goes wrong. Play Kf7.'),
      },
    },
    coachText: {
      1: paragraphs('A new position, with your rook pawn on h7.', 'Rook pawns bring stalemate tricks near the corner.', 'Test the natural king approach.', 'Play Ke6.'),
      3: paragraphs('Black’s king went into the corner.', 'Come closer to support the pawns.', 'Play Kf7.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e5', to: 'e6', color: 'green' }] },
      3: { arrows: [{ from: 'e6', to: 'f7', color: 'green' }], squares: [{ square: 'g8', color: 'red' }], note: 'Red is g8: with f7 covered too, Black’s king will have no move.' },
    },
    completionText: paragraphs('Stalemate: a draw.', 'Black’s king has no legal move and is not in check.', 'With a rook pawn in the corner, the natural approach boxes the king in.'),
  },
  {
    id: 'connected-pawns-6',
    distinctnessNote: 'Example 4, the fix: give up the rook pawn with h8=Q+. After ...Kxh8, the g-pawn and king win with no stalemate tricks.',
    startFen: STALEMATE_TRAP,
    moves: ['h7h8q', 'g7h8', 'e5f6', 'h8g8', 'g6g7', 'g8h7', 'f6f7', 'h7h6', 'g7g8q'],
    coachText: {
      1: paragraphs('Same position.', 'You do not need to keep both pawns of the pair alive.', 'Give up the rook pawn: it is the one causing the stalemate tricks.', 'Play h8=Q+.'),
      3: paragraphs('Black took it, and now the g-pawn wins on its own.', 'Bring your king next to it.', 'Play Kf6.'),
      5: paragraphs(
        'Black’s king stepped in front of your pawn.',
        'Push: your king on f6 protects g7.',
        'Play g7.',
      ),
      7: paragraphs(
        'Black’s king attacks the pawn, but your king protects it.',
        'From f7 your king also guards g8.',
        'Play Kf7.',
      ),
      9: paragraphs(
        'Promote.',
        'Play g8=Q.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'h7', to: 'h8', color: 'green' }], note: 'Green gives up the rook pawn.' },
      3: { arrows: [{ from: 'e5', to: 'f6', color: 'green' }] },
      5: { arrows: [{ from: 'g6', to: 'g7', color: 'green' }] },
      7: { arrows: [{ from: 'f6', to: 'f7', color: 'green' }], squares: [{ square: 'g8', color: 'blue' }], note: 'Blue is the queening square your king covers.' },
      9: { arrows: [{ from: 'g7', to: 'g8', color: 'green' }] },
    },
    completionText: paragraphs('You win.', 'The rook pawn was the source of the stalemate tricks, so you gave it up and won with the other pawn.'),
  },
  {
    id: 'connected-pawns-7',
    distinctnessNote: 'Example 5: Black’s c-pawn is about to queen, but Kf6 and Kf7 build a mating net with the connected pawns, and Qg6 is mate.',
    startFen: '7k/8/6PP/5K2/8/2p5/8/8 w - - 0 1',
    moves: ['f5f6', 'c3c2', 'f6f7', 'c2c1q', 'g6g7', 'h8h7', 'g7g8q', 'h7h6', 'g8g6'],
    coachText: {
      1: paragraphs('A new position. Black’s c-pawn is close to queening, and Black’s king blocks your pawns.', 'Pushing a pawn now would let Black’s king blockade them.', 'Improve your king first.', 'Play Kf6.'),
      3: paragraphs('Keep closing in.', 'You can let Black queen: your pawns and king are building a mating net.', 'Play Kf7.'),
      5: paragraphs('Black queened.', 'Now check, and keep checking.', 'Play g7+.'),
      7: paragraphs('Promote, with check.', 'Play g8=Q+.'),
      9: paragraphs('Checkmate.', 'Play Qg6#.'),
    },
    visuals: {
      1: { arrows: [{ from: 'f5', to: 'f6', color: 'green' }] },
      3: { arrows: [{ from: 'f6', to: 'f7', color: 'green' }], squares: [{ square: 'g8', color: 'blue' }, { square: 'g7', color: 'blue' }], note: 'Blue shows squares your king takes from Black’s king.' },
      5: { arrows: [{ from: 'g6', to: 'g7', color: 'green' }] },
      7: { arrows: [{ from: 'g7', to: 'g8', color: 'green' }] },
      9: { arrows: [{ from: 'g8', to: 'g6', color: 'green' }] },
    },
    completionText: paragraphs('Checkmate.', 'You deliberately let Black queen, because your connected pawns and king had a forced mating net.'),
  },
  {
    id: 'connected-pawns-8',
    sceneRole: 'experiment',
    distinctnessNote: 'Example 6, experiment: b6 lets the bishop blockade on b7, and Black’s king can come back. The win is gone.',
    startFen: BISHOP,
    moves: ['b5b6', 'c8b7'],
    betterMoves: {
      1: {
        c5c6: paragraphs('c6 is the only move that keeps the win.', 'We will play it in the next example.', 'Test the push on the b-file first. Play b6.'),
      },
    },
    coachText: {
      1: paragraphs('A new position: two connected pawns against a light-squared bishop, with the kings far away.', 'Which pawn you push matters.', 'Test the push on the b-file.', 'Play b6.'),
    },
    visuals: {
      1: { arrows: [{ from: 'b5', to: 'b6', color: 'green' }], squares: [{ square: 'b7', color: 'red' }], note: 'Red is b7, a light square the bishop can reach.' },
    },
    completionText: paragraphs('A draw.', 'The bishop blockades on b7, a light square, and Black’s king has time to come back.'),
  },
  {
    id: 'connected-pawns-9',
    practiceEligible: true,
    keyMoves: [1],
    distinctnessNote: 'Example 6, the fix: c6 takes the light squares from the bishop. The b-pawn queens on b8, a dark square the bishop can never cover.',
    startFen: BISHOP,
    moves: ['c5c6', 'h4g5', 'b5b6', 'g5f6', 'b6b7', 'c8b7', 'c6b7', 'f6e7', 'b7b8q'],
    coachText: {
      1: paragraphs('Same position.', 'Push the pawn that stops the bishop’s blockade.', 'On c6 your pawn takes b7 away, and your b-pawn will queen on b8, a dark square the bishop can never cover.', 'This is the only winning move.', 'Play c6.'),
      3: paragraphs('Now the b-pawn runs.', 'Play b6.'),
      5: paragraphs(
        'Black’s king is still far away.',
        'Push on: if the bishop takes on b7, your c-pawn takes back.',
        'Play b7.',
      ),
      7: paragraphs('The bishop gave itself up on b7.', 'Take it.', 'Play cxb7.'),
      9: paragraphs(
        'Black’s king is too far away.',
        'Promote.',
        'Play b8=Q.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'c5', to: 'c6', color: 'green' }], squares: [{ square: 'b7', color: 'blue' }, { square: 'b8', color: 'yellow' }], note: 'Blue is b7, now covered by your c-pawn. Yellow is b8, a dark square.' },
      3: { arrows: [{ from: 'b5', to: 'b6', color: 'green' }] },
      5: { arrows: [{ from: 'b6', to: 'b7', color: 'green' }] },
      7: { arrows: [{ from: 'c6', to: 'b7', color: 'green' }] },
      9: { arrows: [{ from: 'b7', to: 'b8', color: 'green' }] },
    },
    refutations: {
      1: {
        b5b6: { text: paragraphs('You tested this already.', 'The bishop blockades on b7.'), reply: 'c8b7' },
      },
    },
    completionText: paragraphs('You win.', 'Against a bishop, push the pawn that stops it from blockading.'),
  },
  {
    id: 'connected-pawns-10',
    distinctnessNote: 'Example 7: with both kings far away, a pair of connected pawns on the sixth rank is stronger than a rook. After c6, Rb8 and c7, the rook takes b6 and c8=Q follows.',
    startFen: '7r/8/1P6/2P5/7k/8/7K/8 w - - 0 1',
    moves: ['c5c6', 'h8b8', 'c6c7', 'b8b6', 'c7c8q'],
    coachText: {
      1: paragraphs('A new position: two pawns against a rook, with both kings far away.', 'With both kings far away, a connected pair on the sixth rank can beat a rook.', 'For Black it works the same way, with the pair on the third rank.', 'Play c6.'),
      3: paragraphs('The rook attacks b6.', 'Push the other one: the rook cannot stop both.', 'Play c7.'),
      5: paragraphs('The rook took b6.', 'Promote.', 'Play c8=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'c5', to: 'c6', color: 'green' }] },
      3: { arrows: [{ from: 'c6', to: 'c7', color: 'green' }], squares: [{ square: 'c8', color: 'yellow' }], note: 'Yellow is the promotion square.' },
      5: { arrows: [{ from: 'c7', to: 'c8', color: 'green' }] },
    },
    completionText: paragraphs('You win: a queen against a rook.', 'It only holds while the other king is too far off to join in.'),
  },
  {
    id: 'connected-pawns-11',
    learnerSide: 'black',
    practiceEligible: true,
    distinctnessNote: 'Real game: Janata–Smyslov, Lugano Olympiad 1968. The b- and c-pawns leapfrog: b4, c3, b3, c2+, each pawn moving only onto a protected square.',
    startFen: '8/8/4k3/1pp5/2p1PP2/8/3K4/8 b - - 1 39',
    moves: ['b5b4', 'd2c2', 'c4c3', 'c2c1', 'b4b3', 'c1b1', 'c3c2', 'b1c1'],
    coachText: {
      1: paragraphs('A real game: Janata against Smyslov, Lugano Olympiad 1968. You are Black.', 'Your connected pair is the b5 and c4 pawns. The front pawn is c4.', 'Pushing it with check looks forcing, but on c3 nothing protects it, and White’s king takes it.', 'Bring the rear pawn up instead.', 'Play b4.'),
      3: paragraphs('Now it is the front pawn’s turn.', 'On c3 it is protected by the b4 pawn.', 'Play c3.'),
      5: paragraphs('The b-pawn is behind again.', 'Pushing c2 now would leave that pawn unprotected, and White’s king would take it.', 'Bring the b-pawn up first.', 'Play b3.'),
      7: paragraphs('The front pawn can advance again: on c2 it is protected by b3.', 'Play c2+.'),
    },
    visuals: {
      1: { arrows: [{ from: 'b5', to: 'b4', color: 'green' }], squares: [{ square: 'c3', color: 'red' }], note: 'Red is c3, unprotected until b4 arrives.' },
      3: { arrows: [{ from: 'c4', to: 'c3', color: 'green' }, { from: 'b4', to: 'c3', color: 'blue' }], note: 'Blue shows the b4 pawn protecting c3.' },
      5: { arrows: [{ from: 'b4', to: 'b3', color: 'green' }], squares: [{ square: 'c2', color: 'red' }], note: 'Red is c2, unprotected until b3 arrives.' },
      7: { arrows: [{ from: 'c3', to: 'c2', color: 'green' }, { from: 'b3', to: 'c2', color: 'blue' }], note: 'Blue shows the b3 pawn protecting c2.' },
    },
    refutations: {
      1: {
        c4c3: { text: paragraphs('The front pawn is unprotected on c3, and White’s king takes it.', 'That throws the win away. Bring the rear pawn up first.'), reply: 'd2c3' },
      },
      5: {
        c3c2: { text: paragraphs('The front pawn is unprotected on c2, and White’s king takes it.', 'Bring the b-pawn up first.'), reply: 'c1c2' },
      },
    },
    completionText: paragraphs('Smyslov played b4 and c3, and White resigned.', 'The pawns took turns: the rear pawn caught up, then the front pawn stepped onto a protected square.', 'White’s king cannot take either pawn, and Black wins.'),
  },
].map((scene, index, all) => ({
  name: 'Connected Passed Pawns',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'connected-pawns-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
