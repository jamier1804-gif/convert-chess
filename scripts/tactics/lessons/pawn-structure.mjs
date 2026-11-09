// Pawn structure: see forks.mjs for the format. The engine can't judge "a good plan", so every scene here is a position where the
// structural feature is confirmed by src/lib/strategy/detect.ts and the move that exploits it is the engine's clear best.
export default {
  course: 'pawn-structure',
  lessons: [
    {
      id: 'isolated-pawns',
      intro: [
        'An isolated pawn has no friendly pawn on either neighbouring file.',
        'No pawn can ever defend it, so a piece or the king has to guard it.',
        'That makes it a target: attack it, and the defender gets tied down.',
      ],
      scenes: [
        {
          id: 'king-takes-the-pawn', role: 'lesson', title: 'The king walks to it',
          fen: '8/8/7p/pk3p1P/3K1Pp1/1P4P1/8/8 b - - 6 52',
          steps: [
            {
              move: 'Kb4', reply: 'Ke5', features: [['isolatedPawns', 'w', 'b3']],
              text: [
                'This is from a real game.',
                'White\'s pawn on b3 is isolated: there are no white pawns on the a or c files.',
                'The white king is on d4, and it cannot reach b3 in time.',
                'Attack the pawn with your king.',
              ],
              visuals: { arrows: [['b5', 'b4', 'g']], squares: [['b3', 'r']], note: 'Red: the isolated pawn.' },
            },
            {
              move: 'Kxb3',
              text: ['White\'s king went after your pawns instead.', 'Take the isolated pawn.'],
              visuals: { arrows: [['b4', 'b3', 'g']] },
            },
          ],
          done: ['No pawn could defend b3, and the king was too far away.', 'That is why an isolated pawn is a weakness.'],
        },
        {
          id: 'rook-ending-isolated', role: 'lesson', title: 'Trade the defender, take the pawn',
          fen: '8/5p2/3p3p/8/4p1P1/2k1PP2/r1P1K3/2R5 b - - 0 39',
          steps: [
            {
              move: 'Rxc2+', reply: 'Rxc2', features: [['isolatedPawns', 'w', 'c2']],
              text: [
                'This is from a real game.',
                'White\'s pawn on c2 is isolated: there are no white pawns on the b or d files.',
                'Your rook on a2 and your king on c3 both attack it.',
                'Only the rook on c1 defends it.',
              ],
              visuals: { arrows: [['a2', 'c2', 'g']], squares: [['c2', 'r'], ['c1', 'b']], note: 'Red: the isolated pawn. Blue: its only defender.' },
            },
            {
              move: 'Kxc2',
              text: ['The rooks came off, and nothing defends the pawn.', 'Take it with the king.'],
              visuals: { arrows: [['c3', 'c2', 'g']] },
            },
          ],
          done: ['You traded the only defender, then took the pawn.', 'Attack an isolated pawn with more pieces than defend it.'],
        },
        {
          id: 'find-the-isolated-pawn', role: 'test', title: 'Win the isolated pawn',
          ask: ['White to move.', 'One black pawn has no pawn beside it, and nothing defends it.', 'Win it.'],
          fen: '8/8/8/pK2k3/P7/8/8/8 w - - 10 45',
          steps: [{
            move: 'Kxa5', features: [['isolatedPawns', 'b', 'a5']], hint: 'Your king is next to the pawn.',
            text: ['The black pawn on a5 is isolated, and the black king is too far away.', 'Your king takes it.'],
            visuals: { arrows: [['b5', 'a5', 'g']], squares: [['a5', 'r']] },
          }],
          done: ['Before you plan anything, look for a pawn that nothing can defend.'],
        },
      ],
      takeaway: [
        'An isolated pawn has no pawn beside it.',
        'Attack it with a king or a piece, and make the defender do the work.',
        'If you have the isolated pawn, keep your pieces close enough to defend it.',
      ],
    },
    {
      id: 'doubled-pawns',
      intro: [
        'Doubled pawns are two pawns of the same colour on one file.',
        'They cannot defend each other, and together they attack fewer squares than two pawns on separate files.',
        'Often the front or the rear pawn has no defender, so it can be won.',
      ],
      scenes: [
        {
          id: 'doubled-d-pawns', role: 'lesson', title: 'Take the pawn that nothing defends',
          fen: '8/1p6/p2p4/3P1k2/PPPP1p2/8/6K1/8 b - - 2 43',
          steps: [
            {
              move: 'Ke4', reply: 'Kf2', features: [['doubledPawns', 'w', 'd4'], ['doubledPawns', 'w', 'd5']],
              text: [
                'This is from a real game.',
                'White has pawns on d4 and d5, one in front of the other.',
                'They cannot defend each other, and no other pawn defends the one on d4.',
                'Your king can attack it.',
              ],
              visuals: { arrows: [['f5', 'e4', 'g']], squares: [['d4', 'r'], ['d5', 'y']], note: 'Red: the pawn nothing defends. Yellow: the pawn in front of it.' },
            },
            {
              move: 'Kxd4',
              text: ['Take the pawn on d4.'],
              visuals: { arrows: [['e4', 'd4', 'g']] },
            },
          ],
          done: ['The doubled pawn on d4 could not be protected by the pawn in front of it.', 'Doubled pawns are weak because they cannot defend each other.'],
        },
        {
          id: 'doubled-b-pawns', role: 'lesson', title: 'Take the front pawn',
          fen: '8/7p/6k1/p4pP1/PPp2K1P/8/1P6/8 b - - 0 54',
          steps: [{
            move: 'axb4', features: [['doubledPawns', 'w', 'b4'], ['doubledPawns', 'w', 'b2']],
            text: [
              'This is from a real game.',
              'White has pawns on b2 and b4.',
              'The pawn on b2 is behind the pawn on b4, so it cannot take back.',
              'Your a-pawn takes the front pawn for free.',
            ],
            visuals: { arrows: [['a5', 'b4', 'g']], squares: [['b4', 'r'], ['b2', 'y']], note: 'Red: the pawn that falls. Yellow: the pawn that cannot defend it.' },
          }],
          done: ['You won a pawn, because the doubled pawn behind could not recapture.', 'Count the defenders before you attack, and remember a pawn behind another on the same file defends nothing.'],
        },
      ],
      takeaway: [
        'Doubled pawns cannot protect each other.',
        'Look for one that nothing else defends, and attack it.',
        'Avoid doubling your own pawns unless you get something for it.',
      ],
    },
    {
      id: 'passed-pawns',
      intro: [
        'A passed pawn has no enemy pawn in front of it on its own file or the two beside it.',
        'Only pieces can stop it, so it can walk to the last rank.',
        'A passed pawn is worth more as it gets closer to promotion.',
      ],
      scenes: [
        {
          id: 'push-with-the-king', role: 'lesson', title: 'Push it, with the king close',
          fen: '8/8/8/KP6/5p1P/5k2/4bP2/8 w - - 1 50',
          steps: [
            {
              move: 'b6', reply: 'Bd3', replyMargin: 80, features: [['passedPawns', 'w', 'b5']],
              text: [
                'This is from a real game.',
                'White\'s pawn on b5 is passed: Black has no pawns on the a, b or c files.',
                'Your king on a5 is right behind it.',
                'Push it.',
              ],
              visuals: { arrows: [['b5', 'b6', 'g']], squares: [['b5', 'y'], ['a5', 'b']], note: 'Yellow: the passed pawn. Blue: its king.' },
            },
            {
              move: 'b7',
              text: ['Push again.', 'The pawn is one step from the last rank.'],
              visuals: { arrows: [['b6', 'b7', 'g']] },
            },
          ],
          done: ['The pawn is one square from promotion, and Black has to stop it.', 'A passed pawn with the king beside it is very strong.'],
        },
        {
          id: 'push-with-a-knight', role: 'lesson', title: 'Push it where it is guarded',
          fen: '8/8/4PK1k/3N4/7P/8/8/r7 w - - 5 71',
          steps: [{
            move: 'e7', features: [['passedPawns', 'w', 'e6']],
            text: [
              'This is from a real game.',
              'The pawn on e6 is passed, and Black has no pawns left.',
              'Push it to e7.',
              'Your king on f6 and your knight on d5 both guard that square.',
            ],
            visuals: { arrows: [['e6', 'e7', 'g']], squares: [['f6', 'b'], ['d5', 'b']], note: 'Blue: the pieces that guard e7.' },
          }],
          done: ['Push a passed pawn to a square your pieces guard.', 'Then the opponent has to stop it with a piece, which keeps them tied down.'],
        },
        {
          id: 'find-the-passed-pawn', role: 'test', title: 'Push the passed pawn',
          ask: ['Black to move.', 'Your pawn on a4 is passed, and so is the one on b5.', 'Push the one that is furthest forward.'],
          fen: '8/8/8/1p1N4/p2K4/1k6/8/8 b - - 0 50',
          steps: [{
            move: 'a3', features: [['passedPawns', 'b', 'a4'], ['passedPawns', 'b', 'b5']], hint: 'The a-pawn is the one furthest forward, and your king guards it.',
            text: ['The pawn on a3 is a step closer to promotion, and your king on b3 stands next to it.'],
            visuals: { arrows: [['a4', 'a3', 'g']], squares: [['b3', 'b']] },
          }],
          done: ['Before every move in an ending, look for a passed pawn and push it.'],
        },
      ],
      takeaway: [
        'A passed pawn has no enemy pawn in front of it or beside its path.',
        'Push it with the king or a piece close behind.',
        'Remember to stop the enemy\'s passed pawn too.',
      ],
    },
    {
      id: 'backward-pawns',
      intro: [
        'A backward pawn has friendly pawns beside it that have moved further forward.',
        'No pawn can defend it, and it cannot move forward safely, because an enemy pawn covers the square in front of it.',
        'Put a piece or a king on that file, and it becomes a target.',
      ],
      scenes: [
        {
          id: 'king-on-b4', role: 'lesson', title: 'Attack it on the file',
          fen: '8/8/2k4p/1p4pP/p1K3P1/P2P4/8/8 w - - 0 44',
          steps: [
            {
              move: 'Kb4', reply: 'Kd5', features: [['backwardPawns', 'b', 'b5']],
              text: [
                'This is from a real game.',
                'Black\'s pawn on b5 is backward: the pawn on a4 has gone past it, so nothing can defend it.',
                'Your pawn on a3 covers b4, the square in front of it.',
                'Put your king there.',
              ],
              visuals: { arrows: [['c4', 'b4', 'g']], squares: [['b5', 'r'], ['a3', 'b']], note: 'Red: the backward pawn. Blue: your pawn that covers b4.' },
            },
            {
              move: 'Kxb5',
              text: ['Black\'s king went away, and nothing defends the pawn.', 'Take it.'],
              visuals: { arrows: [['b4', 'b5', 'g']] },
            },
          ],
          done: ['The pawn on b5 could not move and could not be defended.', 'A backward pawn on an open file is a target.'],
        },
        {
          id: 'king-on-b4-black', role: 'lesson', title: 'Win it with the king',
          fen: '8/8/8/p2k2p1/P2p1pP1/1P1K1P2/8/8 b - - 0 42',
          steps: [
            {
              move: 'Kc5', reply: 'Ke4', features: [['backwardPawns', 'w', 'b3']],
              text: [
                'This is from a real game.',
                'White\'s pawn on b3 is backward: the pawn on a4 has gone past it.',
                'Your pawn on a5 covers b4, the square in front of it.',
                'Walk the king toward it.',
              ],
              visuals: { arrows: [['d5', 'c5', 'g']], squares: [['b3', 'r'], ['a5', 'b']], note: 'Red: the backward pawn. Blue: your pawn that covers b4.' },
            },
            {
              move: 'Kb4', reply: 'Kxd4',
              text: ['The king steps to b4, which your pawn on a5 protects.', 'It attacks the pawn on b3.'],
              visuals: { arrows: [['c5', 'b4', 'g']], squares: [['b3', 'r']] },
            },
            {
              move: 'Kxb3',
              text: ['White took a pawn too, but yours is the one that matters.', 'Take the backward pawn.'],
              visuals: { arrows: [['b4', 'b3', 'g']] },
            },
          ],
          done: ['You won the backward pawn.', 'Cover the square in front of it with a pawn, then bring the king.'],
        },
        {
          id: 'find-the-backward-pawn', role: 'test', title: 'Attack the backward pawn',
          ask: ['Black to move.', 'The white pawn on e2 cannot be defended by a pawn.', 'Attack it with the king.'],
          fen: '8/8/8/7p/1K1k1p1P/3P4/4P3/8 b - - 2 47',
          steps: [{
            move: 'Ke3', features: [['backwardPawns', 'w', 'e2']], hint: 'Your pawn on f4 covers e3.',
            text: ['The king steps to e3, which your pawn on f4 protects.', 'It attacks the pawn on e2 and the pawn on d3.'],
            visuals: { arrows: [['d4', 'e3', 'g']], squares: [['e2', 'r'], ['f4', 'b']] },
          }],
          done: ['Before you plan anything, look for a pawn that cannot be defended and attack it.'],
        },
      ],
      takeaway: [
        'A backward pawn is stuck behind its neighbours.',
        'Cover the square in front of it, then attack it along the file.',
        'If you have one, try to push it with support, or trade it.',
      ],
    },
  ],
};
