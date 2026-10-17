// Outside Passed Pawns: a passed pawn far from the other pawns is a decoy.
// Push it until the enemy king has to chase it, then win the other wing with
// your king. The decoy does not have to survive.
//
// Follows a video lesson, line for line, as supplied by the course author.
// Example 1: push the a-pawn, then take e5 and g6. Example 2: create the
// passer with b5. Example 3: a3? allows ...a4 and Black wins; b3! first, then
// a3 and b4. Example 4: c5+ sacrifices a pawn to create the passer. Last: the
// real games Burn–Rubinstein 1912 and Rubinstein–Duras 1911.
//
// The video positions have 8 to 10 pieces, beyond the tablebase, so those
// scenes carry skipGate: their lines come from the course author. The real
// games go through scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'An outside passed pawn is a decoy: push it until the enemy king has to chase it, then win the other wing with your king.';
const MOVE_ORDER = '8/8/4k1p1/p3p1Pp/4K2P/8/PP6/8 w - - 0 1';
const go = (from, to, extra = {}) => ({ arrows: [{ from, to, color: 'green' }, ...(extra.arrows ?? [])], ...(extra.squares ? { squares: extra.squares } : {}), ...(extra.note ? { note: extra.note } : {}) });
const road = (from, to) => ({ arrows: [{ from, to, color: 'blue' }] });

export const outsidePassedPawnScenes = [
  {
    id: 'outside-passer-1',
    skipGate: true,
    expectedResult: 'win', // Stockfish 18, 45 s: a5 #+16
    distinctnessNote: 'Example 1: White already has an outside a-pawn. Pushing it drags Black’s king to the queenside, and White’s king takes e5 and g6 and queens the g-pawn.',
    startFen: '8/8/4k1p1/4p1Pp/P3K2P/8/8/8 w - - 0 1',
    moves: ['a4a5', 'e6d6', 'a5a6', 'd6c6', 'e4e5', 'c6b6', 'e5f6', 'b6a6', 'f6g6', 'a6b5', 'g6f7', 'b5c5', 'g5g6', 'c5d5', 'g6g7', 'd5e5', 'g7g8q'],
    coachText: {
      1: paragraphs('Welcome to the Distant Passer.', 'An outside passed pawn sits well away from the rest, most often on the a- or h-file.', 'An outside passer is strong because it drags the enemy king away from the action.', 'You are White. Your king already stands in front of Black’s e-pawn.', 'Push the a-pawn far enough that Black’s king has to chase it.', 'Play a5.'),
      3: paragraphs(
        'Black’s king is heading for the pawn, but from d6 it still guards e5.',
        'Push again: the further the pawn goes, the further the king must follow.',
        'Play a6.',
      ),
      5: paragraphs(
        'Black’s king stepped to c6 to catch the pawn, and that left e5 without a guard.',
        'Take it, and your king has a road into Black’s kingside.',
        'Play Kxe5.',
      ),
      7: paragraphs(
        'Black’s king is about to take the a-pawn, but that leaves it on the edge of the board, far from the kingside.',
        'Let the a-pawn go: it has already done its job.',
        'Go for the kingside pawns instead.',
        'Play Kf6.',
      ),
      9: paragraphs(
        'Black’s king took the a-pawn, on the far edge of the board.',
        'Nothing defends g6, so collect it.',
        'Play Kxg6.',
      ),
      11: paragraphs(
        'Black’s king is starting the long trip back.',
        'Your king on g6 is standing in front of your own g-pawn, so step aside.',
        'From f7 it also guards the pawn’s path.',
        'Play Kf7.',
      ),
      13: paragraphs(
        'Black’s king is still on the c-file, far too far away to catch the g-pawn.',
        'Push.',
        'Play g6.',
      ),
      15: paragraphs(
        'Your king on f7 guards g7 and g8, so the pawn walks in.',
        'Play g7.',
      ),
      17: paragraphs(
        'Black’s king arrives much too late.',
        'Promote.',
        'Play g8=Q.',
      ),
    },
    visuals: {
      1: go('a4', 'a5', { arrows: [{ from: 'a5', to: 'a8', color: 'blue' }], note: 'Blue is the road Black’s king has to block.' }),
      3: go('a5', 'a6'),
      5: go('e4', 'e5'),
      7: go('e5', 'f6', { arrows: [{ from: 'f6', to: 'g6', color: 'blue' }], note: 'Blue shows your next target.' }),
      9: go('f6', 'g6'),
      11: go('g6', 'f7', { squares: [{ square: 'g8', color: 'yellow' }], note: 'Yellow is the promotion square.' }),
      13: go('g5', 'g6'),
      15: go('g6', 'g7'),
      17: go('g7', 'g8'),
    },
    completionText: paragraphs('You win.', 'The outside pawn was lost, but it bought enough time for your king to win the other wing.', 'The decoy pawn can be lost: its only job is to pull the king away.'),
  },
  {
    id: 'outside-passer-2',
    skipGate: true,
    expectedResult: 'win', // Stockfish 18, 45 s: b5 #+19
    distinctnessNote: 'Example 2: b5 forces axb5, and axb5 leaves White with an outside b-pawn. It drags Black’s king to b6 while White wins e5 and g6.',
    startFen: '8/8/p3k1p1/4p1Pp/PP2K2P/8/8/8 w - - 0 1',
    moves: ['b4b5', 'a6b5', 'a4b5', 'e6d6', 'b5b6', 'd6c6', 'e4e5', 'c6b6', 'e5f6', 'b6c6', 'f6g6', 'c6d5', 'g6f7', 'd5c4', 'g5g6', 'c4d5', 'g6g7', 'd5e5', 'g7g8q'],
    coachText: {
      1: paragraphs('A new position: now you have b4 as well, and Black has a6, so nobody has an outside passer yet.', 'Create one with a pawn exchange.', 'Play b5.'),
      3: paragraphs(
        'Black took on b5.',
        'Recapture with the a-pawn: your new b-pawn is passed, and a long way from Black’s king.',
        'Play axb5.',
      ),
      5: paragraphs(
        'Black’s king is on d6, still guarding e5.',
        'Push the passer, so the king has to choose between the pawn and e5.',
        'Play b6.',
      ),
      7: paragraphs(
        'Black’s king had to go after the b-pawn, and e5 lost its guard.',
        'Take it, and your king is through to the kingside.',
        'Play Kxe5.',
      ),
      9: paragraphs(
        'Black’s king took the b-pawn, but now it is stranded on the queenside.',
        'Head for the kingside pawns.',
        'Play Kf6.',
      ),
      11: paragraphs(
        'Black’s king is far too far away to defend g6.',
        'Take it.',
        'Play Kxg6.',
      ),
      13: paragraphs(
        'Your king stands in front of your g-pawn, so step aside to f7.',
        'From there it also guards the pawn’s path.',
        'Play Kf7.',
      ),
      15: paragraphs(
        'Black’s king cannot get back in time.',
        'Push.',
        'Play g6.',
      ),
      17: paragraphs(
        'Your king on f7 covers g7 and g8.',
        'Play g7.',
      ),
      19: paragraphs(
        'Black’s king is too late.',
        'Promote.',
        'Play g8=Q.',
      ),
    },
    visuals: {
      1: go('b4', 'b5'),
      3: go('a4', 'b5'),
      5: go('b5', 'b6'),
      7: go('e4', 'e5'),
      9: go('e5', 'f6'),
      11: go('f6', 'g6'),
      13: go('g6', 'f7', { squares: [{ square: 'g8', color: 'yellow' }], note: 'Yellow is the promotion square.' }),
      15: go('g5', 'g6'),
      17: go('g6', 'g7'),
      19: go('g7', 'g8'),
    },
    completionText: paragraphs(
      'You win.',
      'You did not start with an outside passer, but the exchange on b5 created one.',
      'Making an outside passer can be as strong as already having one.',
    ),
  },
  {
    id: 'outside-passer-3',
    skipGate: true,
    // a3 loses (engine-only, 10 pieces; Magnus, Stockfish 240 s d73): after a3 a4
    // Black mates in 20, and Kd3/Ke3/Kf3 are all mated in 19/16/15 (d102-103).
    // The main line reaches 8/8/6p1/2K3Pp/7q/P3k3/8/8 w after 12...Qxh4, which
    // the Lichess tablebase rates lost for White. b3 is the only win (after b3
    // a4, bxa4 mates in 17). No sceneRole: lessonGate.test.ts requires
    // verified==='tablebase' for any line with a sceneRole.
    expectedResult: 'loss',
    distinctnessNote: 'Example 3, experiment: a3 lets Black answer a4, fixing the queenside. White cannot create the passer, and Black’s king invades the kingside and queens.',
    startFen: MOVE_ORDER,
    moves: ['a2a3', 'a5a4', 'e4e3', 'e6f5', 'e3f3', 'e5e4', 'f3e3', 'f5e5', 'e3e2', 'e5f4', 'e2f2', 'f4g4', 'f2g2', 'g4h4', 'g2f2', 'h4g5', 'f2e2', 'g5f4', 'e2f2', 'g6g5', 'f2g2', 'g5g4', 'g2f2', 'g4g3', 'f2g2', 'e4e3', 'g2f1', 'f4f3', 'f1g1', 'e3e2', 'g1h1', 'e2e1q'],
    betterMoves: {
      1: {
        b2b3: paragraphs('b3 is the better move order, and it keeps the win: after b3, ...a4 no longer fixes both your pawns.', 'You will play it in the next example.', 'First, test a3 and see how it loses. Play a3.'),
      },
    },
    coachText: {
      1: paragraphs('A new position. Your plan is a3 and b4, making a passer out on the wing.', 'Test the natural move order first.', 'Play a3.'),
      3: paragraphs('Black answered a4, and that fixes your queenside.', 'If you push b4 now, Black takes it en passant, so you can no longer create the passer.', 'Black’s king is free to invade the kingside.', 'Play Ke3.'),
      5: paragraphs(
        'Black’s king went to f5, eyeing your g5 and h4 pawns.',
        'Bring your king back toward them.',
        'Play Kf3.',
      ),
      7: paragraphs(
        'Black pushed the e-pawn with check, and your king has to give ground.',
        'Play Ke3.',
      ),
      9: paragraphs(
        'Black’s king stepped back to protect its e-pawn.',
        'Your queenside pawns are fixed, and Black’s king is the more active one: you have no useful plan.',
        'Play Ke2.',
      ),
      11: paragraphs(
        'Black’s king is entering your kingside, heading for h4 and g5.',
        'Play Kf2.',
      ),
      13: paragraphs(
        'Black’s king attacks h4, and you cannot defend it: g3 and h3 are both next to Black’s king.',
        'Play Kg2.',
      ),
      15: paragraphs(
        'Black took h4, and your g5 pawn is next.',
        'Play Kf2.',
      ),
      17: paragraphs(
        'Black took g5 too, and is now two pawns up.',
        'Play Ke2.',
      ),
      19: paragraphs(
        'Black’s king and pawns are coming forward together.',
        'Play Kf2.',
      ),
      21: paragraphs(
        'Black is pushing the kingside pawns now.',
        'Play Kg2.',
      ),
      23: paragraphs(
        'Your king can only wait.',
        'Play Kf2.',
      ),
      25: paragraphs(
        'Another pawn push with check.',
        'Play Kg2.',
      ),
      27: paragraphs(
        'The e-pawn runs as well, and your king cannot stop both pawns.',
        'Play Kf1.',
      ),
      29: paragraphs(
        'Black’s king supports both pawns.',
        'Play Kg1.',
      ),
      31: paragraphs(
        'Nothing helps now: the e-pawn queens next move.',
        'Play Kh1.',
      ),
    },
    visuals: {
      1: go('a2', 'a3', { arrows: [{ from: 'a5', to: 'a4', color: 'red' }], note: 'Red shows Black’s answer.' }),
      3: go('e4', 'e3'),
      5: go('e3', 'f3'),
      7: go('f3', 'e3'),
      9: go('e3', 'e2'),
      11: go('e2', 'f2'),
      13: go('f2', 'g2'),
      15: go('g2', 'f2'),
      17: go('f2', 'e2'),
      19: go('e2', 'f2'),
      21: go('f2', 'g2'),
      23: go('g2', 'f2'),
      25: go('f2', 'g2'),
      27: go('g2', 'f1'),
      29: go('f1', 'g1'),
      31: go('g1', 'h1', { squares: [{ square: 'e1', color: 'red' }], note: 'Red is the promotion square.' }),
    },
    completionText: paragraphs('Black queens with checkmate.', 'Racing the outside pawn forward is not the point.', 'First stop the opponent’s counterplay, like a4.'),
  },
  {
    id: 'outside-passer-4',
    skipGate: true,
    expectedResult: 'win', // Stockfish 18, 45 s: b3 #+22
    distinctnessNote: 'Example 3, the fix: b3 first, so ...a4 no longer fixes both pawns. Then a3 and b4 create the outside passer, and White wins.',
    startFen: MOVE_ORDER,
    moves: ['b2b3', 'e6d6', 'a2a3', 'd6e6', 'b3b4', 'a5b4', 'a3b4', 'e6d6', 'b4b5', 'd6c5', 'e4e5', 'c5b5', 'e5f6', 'b5c5', 'f6g6', 'c5c4', 'g6f7', 'c4d5', 'g5g6', 'd5e5', 'g6g7', 'e5f5', 'g7g8q'],
    coachText: {
      1: paragraphs('Same position.', 'Stop Black’s idea before starting your own: after b3, a4 no longer fixes both your pawns.', 'There is no need to rush when your opponent cannot stop your plan.', 'Play b3.'),
      3: paragraphs(
        'Now a3 is safe: if Black answers with a4, your b3 pawn takes it.',
        'Play a3.',
      ),
      5: paragraphs(
        'Black’s king is just waiting.',
        'Now make the exchange: b4 attacks the a5 pawn.',
        'Play b4.',
      ),
      7: paragraphs(
        'Black took on b4.',
        'Recapture, and your b-pawn is the outside passer.',
        'Play axb4.',
      ),
      9: paragraphs(
        'Black’s king still guards e5 from d6.',
        'Push the decoy, so the king has to choose.',
        'Play b5.',
      ),
      11: paragraphs(
        'Black’s king had to chase the b-pawn, and e5 lost its guard.',
        'Take it.',
        'Play Kxe5.',
      ),
      13: paragraphs(
        'Black’s king took the bait, on the far side of the board.',
        'Go for the kingside pawns.',
        'Play Kf6.',
      ),
      15: paragraphs(
        'Black’s king is far too far away to defend g6.',
        'Take it.',
        'Play Kxg6.',
      ),
      17: paragraphs(
        'Step aside so your g-pawn can run, with your king guarding its path.',
        'Play Kf7.',
      ),
      19: paragraphs(
        'Your king guards g7 and g8, so nothing can stop the pawn.',
        'Play g6.',
      ),
      21: paragraphs(
        'Keep going.',
        'Play g7.',
      ),
      23: paragraphs(
        'Black’s king is one step too slow.',
        'Promote.',
        'Play g8=Q.',
      ),
    },
    visuals: {
      1: go('b2', 'b3', { squares: [{ square: 'a4', color: 'yellow' }], note: 'Yellow is a4, the square Black wanted.' }),
      3: go('a2', 'a3'),
      5: go('b3', 'b4'),
      7: go('a3', 'b4'),
      9: go('b4', 'b5'),
      11: go('e4', 'e5'),
      13: go('e5', 'f6'),
      15: go('f6', 'g6'),
      17: go('g6', 'f7', { squares: [{ square: 'g8', color: 'yellow' }], note: 'Yellow is the promotion square.' }),
      19: go('g5', 'g6'),
      21: go('g6', 'g7'),
      23: go('g7', 'g8'),
    },
    refutations: {
      1: {
        a2a3: { text: paragraphs('You tested this already.', 'Black answers a4 and fixes your queenside pawns.'), reply: 'a5a4' },
      },
    },
    completionText: paragraphs('You win.', 'Move order mattered: stop the fixing move first, then create the passer.'),
  },
  {
    id: 'outside-passer-5',
    skipGate: true,
    expectedResult: 'win', // Stockfish/Magnus 60 s: #+16..24
    distinctnessNote: 'Example 4: c5+ sacrifices a pawn to deflect b6. White’s king takes c5 and c6, the a-pawn drags Black’s king to a5, and White wins the kingside race.',
    startFen: '8/8/1ppk2p1/6Pp/P1PK3P/8/8/8 w - - 0 1',
    moves: ['c4c5', 'b6c5', 'd4c4', 'd6c7', 'c4c5', 'c7b7', 'a4a5', 'b7a6', 'c5c6', 'a6a5', 'c6d6', 'a5b5', 'd6e6', 'b5c5', 'e6f6', 'c5d5', 'f6g6', 'd5c4', 'g6f7', 'c4d5', 'g5g6', 'd5e5', 'g6g7', 'e5f5', 'g7g8q'],
    coachText: {
      1: paragraphs('A new position: nobody has a passed pawn on the queenside.', 'Your king is active, but if Black keeps the structure intact there is no way in.', 'Give up the c-pawn to pull Black’s b6 pawn away and make a passer on the far side.', 'Play c5+.'),
      3: paragraphs(
        'Black took with check, and its b-pawn has left b6.',
        'That makes your a-pawn a passed pawn.',
        'Step out of check, toward the c5 pawn.',
        'Play Kc4.',
      ),
      5: paragraphs(
        'Black’s king went back to c7 to watch your a-pawn.',
        'Win your pawn back.',
        'Play Kxc5.',
      ),
      7: paragraphs(
        'Black’s king stands guard on b7.',
        'Now your a-pawn is the decoy: push it, and the king must go after it.',
        'Play a5.',
      ),
      9: paragraphs(
        'Black’s king went after the a-pawn, and c6 lost its guard.',
        'Take it.',
        'Play Kxc6.',
      ),
      11: paragraphs('Black won the a-pawn as well, but only by pulling its king right over to a5.', 'Your king has cleared the queenside and is much closer to the kingside.', 'Race over.', 'Play Kd6.'),
      13: paragraphs(
        'Black’s king is trying to come back.',
        'Keep racing toward g6.',
        'Play Ke6.',
      ),
      15: paragraphs(
        'You are a step ahead in the race.',
        'Play Kf6.',
      ),
      17: paragraphs(
        'Black’s king cannot reach g6 in time.',
        'Take it.',
        'Play Kxg6.',
      ),
      19: paragraphs(
        'Step aside so your g-pawn can run.',
        'Play Kf7.',
      ),
      21: paragraphs(
        'Your king guards g7 and g8.',
        'Push.',
        'Play g6.',
      ),
      23: paragraphs(
        'Keep pushing.',
        'Play g7.',
      ),
      25: paragraphs(
        'Promote.',
        'Play g8=Q.',
      ),
    },
    visuals: {
      1: go('c4', 'c5'),
      3: go('d4', 'c4'),
      5: go('c4', 'c5'),
      7: go('a4', 'a5'),
      9: go('c5', 'c6'),
      11: go('c6', 'd6', { arrows: [{ from: 'd6', to: 'g6', color: 'blue' }], note: 'Blue is your king’s road to the kingside.' }),
      13: go('d6', 'e6'),
      15: go('e6', 'f6'),
      17: go('f6', 'g6'),
      19: go('g6', 'f7', { squares: [{ square: 'g8', color: 'yellow' }], note: 'Yellow is the promotion square.' }),
      21: go('g5', 'g6'),
      23: go('g6', 'g7'),
      25: go('g7', 'g8'),
    },
    completionText: paragraphs('You win.', 'You created the outside passer with a sacrifice, then used it as bait.', 'Create the decoy, make the king chase it, and win the other side.'),
  },
  {
    id: 'outside-passer-6',
    practiceEligible: true,
    keyMoves: [1, 25],
    learnerSide: 'black',
    distinctnessNote: 'Real game: Burn–Rubinstein, 1912. Escorting the a-pawn draws; Kc5 heads for the centre, the a-pawn drags White’s king away, and Black wins d5 and g5.',
    startFen: '8/8/p5p1/3P2P1/1k6/3K4/8/8 b - - 0 55',
    moves: ['b4c5', 'd3e4', 'c5d6', 'e4d4', 'a6a5', 'd4c4', 'a5a4', 'c4b4', 'd6d5', 'b4a4', 'd5e5', 'a4b4', 'e5f5', 'b4c4', 'f5g5', 'c4d3', 'g5f4', 'd3e2', 'f4g3', 'e2f1', 'g3h2', 'f1f2', 'g6g5', 'f2f3', 'h2h3', 'f3f2', 'g5g4', 'f2f1', 'h3h2', 'f1f2', 'g4g3', 'f2f3', 'g3g2', 'f3f2', 'g2g1q'],
    coachText: {
      1: paragraphs('A real game: Burn against Rubinstein, 1912. You are Black.', 'Your outside passer is the a6 pawn. Escorting it with your king only draws.', 'Send your king toward the centre instead, where White’s pawns are. This is the only winning move.', 'Play Kc5.'),
      3: paragraphs(
        'White’s king came to e4 to defend d5.',
        'Step to d6, still watching the d5 pawn.',
        'Play Kd6.',
      ),
      5: paragraphs(
        'White’s king is tied to d5.',
        'Now use the a-pawn as bait: White’s king will have to chase it.',
        'Play a5.',
      ),
      7: paragraphs(
        'White’s king is going after the pawn.',
        'Keep pushing, to pull it even further away.',
        'Play a4.',
      ),
      9: paragraphs('White’s king went after the a-pawn, so take d5.', 'Play Kxd5.'),
      11: paragraphs(
        'White’s king is stuck on the a-file.',
        'Now go for the g5 pawn.',
        'Play Ke5.',
      ),
      13: paragraphs(
        'White’s king is coming back, but too slowly.',
        'Play Kf5.',
      ),
      15: paragraphs(
        'Take the g5 pawn: then you have the only pawn left on the board.',
        'Play Kxg5.',
      ),
      17: paragraphs('Now escort your own g-pawn. Your king goes first.', 'Play Kf4.'),
      19: paragraphs('Keep leading the way.', 'Play Kg3.'),
      21: paragraphs('Clear the path for your pawn.', 'Play Kh2.'),
      23: paragraphs('Your king controls the queening path. Push.', 'Play g5.'),
      25: paragraphs('Pushing g4 with check now would only draw.', 'Step up first, so your king supports the pawn. This is the only winning move.', 'Play Kh3.'),
      27: paragraphs(
        'Your king on h3 protects g4, so now the pawn can advance.',
        'Play g4.',
      ),
      29: paragraphs('Your king goes back to guard g1.', 'Play Kh2.'),
      31: paragraphs('Push, with check.', 'Play g3+.'),
      33: paragraphs('Push again.', 'Play g2.'),
      35: paragraphs('Promote, with check.', 'Play g1=Q+.'),
    },
    visuals: {
      1: { arrows: [{ from: 'b4', to: 'c5', color: 'green' }] },
      3: { arrows: [{ from: 'c5', to: 'd6', color: 'green' }] },
      5: { arrows: [{ from: 'a6', to: 'a5', color: 'green' }], note: 'Green pushes the bait.' },
      7: { arrows: [{ from: 'a5', to: 'a4', color: 'green' }], note: '' },
      9: { arrows: [{ from: 'd6', to: 'd5', color: 'green' }], note: 'Green takes the pawn.' },
      11: { arrows: [{ from: 'd5', to: 'e5', color: 'green' }, { from: 'e5', to: 'g5', color: 'blue' }], note: 'Blue is your road to g5.' },
      13: { arrows: [{ from: 'e5', to: 'f5', color: 'green' }] },
      15: { arrows: [{ from: 'f5', to: 'g5', color: 'green' }], note: 'Green takes the pawn.' },
      17: { arrows: [{ from: 'g5', to: 'f4', color: 'green' }], note: '' },
      19: { arrows: [{ from: 'f4', to: 'g3', color: 'green' }], note: 'Green leads the way.' },
      21: { arrows: [{ from: 'g3', to: 'h2', color: 'green' }], squares: [{ square: 'g1', color: 'blue' }], note: 'Blue is the queening square your king covers.' },
      23: { arrows: [{ from: 'g6', to: 'g5', color: 'green' }], note: 'Green advances the pawn.' },
      25: { arrows: [{ from: 'h2', to: 'h3', color: 'green' }], squares: [{ square: 'g4', color: 'blue' }], note: 'Blue is g4, which your king will support.' },
      27: { arrows: [{ from: 'g5', to: 'g4', color: 'green' }], note: 'Green advances the pawn.' },
      29: { arrows: [{ from: 'h3', to: 'h2', color: 'green' }], squares: [{ square: 'g1', color: 'blue' }], note: 'Blue is the queening square your king covers.' },
      31: { arrows: [{ from: 'g4', to: 'g3', color: 'green' }], note: 'Green advances the pawn.' },
      33: { arrows: [{ from: 'g3', to: 'g2', color: 'green' }], note: 'Green advances the pawn.' },
      35: { arrows: [{ from: 'g2', to: 'g1', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        b4b5: { text: paragraphs('Escorting the a-pawn only draws.', 'Your king is needed in the centre.'), reply: 'd3d4' },
        b4a5: { text: paragraphs('Escorting the a-pawn only draws.', 'Your king is needed in the centre.'), reply: 'd3d4' },
      },
    },
    completionText: paragraphs('You win, as Rubinstein did.', 'The a-pawn pulled White’s king to a4, and your king took d5 and g5 while it was away.', 'The pawn that queened was not the outside passer.'),
  },
  {
    id: 'outside-passer-7',
    practiceEligible: true,
    distinctnessNote: 'Real game: Rubinstein–Duras, San Sebastian 1911. h6+ throws the bait away; the king walks to a6 while Black’s king takes the h-pawn.',
    startFen: '8/6k1/p7/P6P/6K1/8/8/8 w - - 1 71',
    moves: ['g4g5', 'g7h7', 'g5f6', 'h7h6', 'f6e6', 'h6h5', 'e6d6', 'h5g5', 'd6c6', 'g5f5', 'c6b6', 'f5e6', 'b6a6', 'e6d7', 'a6b7', 'd7d6', 'a5a6', 'd6c5', 'a6a7', 'c5b5', 'a7a8q'],
    coachText: {
      1: paragraphs('You are White. Your h-pawn is the bait, and the a6 pawn is the target.', 'Pushing h6 with check would just give the pawn away.', 'Bring your king toward the queenside.', 'Play Kg5.'),
      3: paragraphs('Black’s king guards the h-pawn’s path.', 'Keep walking.', 'Play Kf6.'),
      5: paragraphs('Black’s king is going for the bait.', 'Play Ke6.'),
      7: paragraphs('Black took the h-pawn, far from the queenside.', 'Play Kd6.'),
      9: paragraphs(
        'Black’s king is three files away from your target.',
        'Keep walking toward a6.',
        'Play Kc6.',
      ),
      11: paragraphs(
        'Black’s king is hurrying back, but it is too slow.',
        'Play Kb6.',
      ),
      13: paragraphs(
        'Take the pawn.',
        'Play Kxa6.',
      ),
      15: paragraphs('Get in front of your pawn.', 'Play Kb7.'),
      17: paragraphs(
        'Your king on b7 controls a8, the queening square.',
        'Push.',
        'Play a6.',
      ),
      19: paragraphs(
        'Black’s king cannot get near a8.',
        'Push again.',
        'Play a7.',
      ),
      21: paragraphs(
        'Promote.',
        'Play a8=Q.',
      ),
    },
    visuals: {
      1: { arrows: [{ from: 'g4', to: 'g5', color: 'green' }] },
      3: { arrows: [{ from: 'g5', to: 'f6', color: 'green' }, { from: 'f6', to: 'a6', color: 'blue' }], note: 'Blue is your road to a6.' },
      5: { arrows: [{ from: 'f6', to: 'e6', color: 'green' }], note: '' },
      7: { arrows: [{ from: 'e6', to: 'd6', color: 'green' }], note: '' },
      9: { arrows: [{ from: 'd6', to: 'c6', color: 'green' }], note: 'Green heads for a6.' },
      11: { arrows: [{ from: 'c6', to: 'b6', color: 'green' }] },
      13: { arrows: [{ from: 'b6', to: 'a6', color: 'green' }], note: 'Green takes the pawn.' },
      15: { arrows: [{ from: 'a6', to: 'b7', color: 'green' }], squares: [{ square: 'a8', color: 'blue' }], note: 'Blue is the queening square your king covers.' },
      17: { arrows: [{ from: 'a5', to: 'a6', color: 'green' }], note: 'Green advances the pawn.' },
      19: { arrows: [{ from: 'a6', to: 'a7', color: 'green' }], note: 'Green advances the pawn.' },
      21: { arrows: [{ from: 'a7', to: 'a8', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        h5h6: { text: paragraphs('Black’s king takes the pawn, and the bait is gone for nothing.', 'This only draws.'), reply: 'g7h6' },
      },
    },
    completionText: paragraphs('You win. Duras resigned when Rubinstein played Kf6.', 'The h-pawn kept Black’s king busy on the kingside while your king took a6.'),
  },
].map((scene, index, all) => ({
  name: 'The Outside Passed Pawn',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'outside-passer-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
