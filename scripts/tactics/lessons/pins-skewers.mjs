// Pins and skewers: see forks.mjs for the format and what is checked.
export default {
  course: 'pins-skewers',
  lessons: [
    {
      id: 'pin-to-king',
      intro: [
        'A pin attacks a piece that cannot move without exposing something more valuable behind it.',
        'When that piece shields its king, it is not allowed to move at all.',
        'Only bishops, rooks and queens can pin, because they attack along lines.',
      ],
      scenes: [
        {
          id: 'attack-is-not-a-pin', role: 'experiment', title: 'Attacking is not pinning',
          fen: '1r5k/1p4p1/1p1b3p/3B4/3R4/5PP1/PP5P/6K1 b - - 0 27',
          steps: [{
            move: 'Be5', flawed: true, reply: 'Rb4',
            text: [
              'Black can attack the rook on d4 with the bishop, from e5.',
              'Attacking a rook with a bishop feels strong, so try it.',
            ],
            after: [
              'The rook is free to move, so it steps away.',
              'It even attacks the pawn on b6 as it goes.',
              'An attack only wins something if the piece cannot escape.',
            ],
            visuals: { arrows: [['d6', 'e5', 'g']], squares: [['d4', 'r']] },
          }],
        },
        {
          id: 'pin-the-rook', role: 'lesson', title: 'Pin the rook',
          fen: '1r5k/1p4p1/1p1b3p/3B4/3R4/5PP1/PP5P/6K1 b - - 0 27',
          steps: [
            {
              move: 'Bc5', claim: 'pinKing', minCp: 300, reply: 'Kf1',
              text: [
                'Now attack the rook from c5 instead.',
                'The white king is on g1, on the same diagonal behind the rook.',
                'If the rook moves, the king would be in check, so the rook cannot move.',
              ],
              visuals: { arrows: [['d6', 'c5', 'g']], squares: [['d4', 'r'], ['g1', 'y']], note: 'Red: the pinned rook. Yellow: the king behind it.' },
              refute: {
                'Be5': {
                  text: ['That is the move you just tried.', 'The rook is not pinned from e5, so it just steps away.', 'Pick the square on the same line as the king.'],
                  reply: 'Rb4',
                },
              },
            },
            {
              move: 'Bxd4',
              text: ['The rook could not move, so White had no way to save it.', 'Take it.'],
              visuals: { arrows: [['c5', 'd4', 'g']] },
            },
          ],
          done: ['A pin works because the piece in front is not allowed to move.', 'Attack it from a square on the same line as the king.'],
        },
        {
          id: 'pin-the-knight', role: 'lesson', title: 'Pin the knight',
          fen: '8/8/2b2kp1/7p/2N1p2P/P5P1/4K3/8 b - - 1 45',
          steps: [
            {
              move: 'Bb5', claim: 'pinKing', minCp: 300, reply: 'Ke3',
              text: [
                'This is from a real game.',
                'The white knight on c4 has no defenders.',
                'A bishop on b5 attacks it, and the king on e2 stands behind it on the same diagonal.',
                'The knight cannot move without exposing its king.',
              ],
              visuals: { arrows: [['c6', 'b5', 'g']], squares: [['c4', 'r'], ['e2', 'y']], note: 'Red: the pinned knight. Yellow: the king behind it.' },
            },
            {
              move: 'Bxc4',
              text: ['White moved the king, which ends the pin.', 'But it is your move, so take the knight now.'],
              visuals: { arrows: [['b5', 'c4', 'g']] },
            },
          ],
          done: ['White could not move the knight, and the king move came too late.', 'Pins win pieces that have no defenders.'],
        },
        {
          id: 'find-the-pin', role: 'test', title: 'Find the pin',
          ask: ['White to move.', 'Pin a black piece to its king.', 'Find the move.'],
          fen: '8/2n3k1/6p1/PR6/3P4/1P5r/1P1K4/8 w - - 3 44',
          steps: [{
            move: 'Rb7', claim: 'pinKing', minCp: 250, reply: 'Kf6', hint: 'Look along the seventh rank.',
            text: ['The rook on b7 attacks the knight on c7, and the king on g7 is behind it on the same rank.', 'The knight cannot move, so it is lost.'],
            visuals: { arrows: [['b5', 'b7', 'g']], squares: [['c7', 'r'], ['g7', 'y']] },
          }],
          done: ['Before every move, look for an enemy piece standing on a line with its king.'],
        },
      ],
      takeaway: [
        'Look for an enemy piece on a line with its king.',
        'Attack it from the line, so it cannot step away.',
        'A pinned piece with no defenders is lost.',
      ],
    },
    {
      id: 'pin-to-piece',
      intro: [
        'A piece can also be pinned to something other than the king.',
        'It is allowed to move, but the piece behind it would then be captured.',
        'So a pinned piece is usually stuck, and the pin gives you time to attack it.',
      ],
      scenes: [
        {
          id: 'pinned-knight', role: 'lesson', title: 'A pin to the rook',
          fen: '1r1r2k1/p1p1qp1p/2B1p1p1/4b3/6P1/1PN1Q2P/P1P5/R4RK1 b - - 1 21',
          steps: [
            {
              move: 'Bd4', claim: 'pinPiece', minCp: 300, reply: 'Qxd4',
              text: [
                'This is from a real game.',
                'A bishop on d4 attacks the queen on e3 and the knight on c3.',
                'The knight is pinned to the rook on a1, so it cannot move without losing the rook.',
                'If the queen takes the bishop, your rook on d8 takes the queen.',
              ],
              visuals: { arrows: [['e5', 'd4', 'g']], squares: [['e3', 'r'], ['c3', 'r'], ['a1', 'y']], note: 'Yellow: the rook the knight is pinned to.' },
            },
            {
              move: 'Rxd4',
              text: ['White took the bishop, so the rook takes the queen.'],
              visuals: { arrows: [['d8', 'd4', 'g']] },
            },
          ],
          done: ['You gave a bishop for a queen.', 'White could not take the bishop safely, and could not save the knight if the queen moved.'],
        },
        {
          id: 'pinned-bishop', role: 'lesson', title: 'A pin along a file',
          fen: 'r5k1/pp3pp1/5b1p/n7/2PB4/1P5P/P4PP1/3RN1K1 b - - 0 24',
          steps: [
            {
              move: 'Rd8', claim: 'pinPiece', minCp: 150, reply: 'Bxf6',
              text: [
                'This is from a real game.',
                'The white bishop on d4 has a rook behind it on d1.',
                'Put your rook on d8, and the bishop is attacked twice, by the rook and by the bishop on f6.',
                'If the bishop moves, your rook takes the rook on d1.',
              ],
              visuals: { arrows: [['a8', 'd8', 'g']], squares: [['d4', 'r'], ['d1', 'y']], note: 'Yellow: the rook the bishop is pinned to.' },
            },
            {
              move: 'Rxd1',
              text: ['White took your bishop, but that moved the pinned bishop.', 'Take the rook.'],
              visuals: { arrows: [['d8', 'd1', 'g']] },
            },
          ],
          done: ['You lost a bishop and won a rook.', 'A pinned piece that is attacked twice cannot be saved.'],
        },
        {
          id: 'find-the-piece-pin', role: 'test', title: 'Find the pin',
          ask: ['Black to move.', 'A bishop move attacks two pieces, and one of them is pinned.', 'Find it.'],
          fen: '3r3k/1pq1p1bp/8/1PP2b1p/2B1P3/2N1Q3/6PP/R5K1 b - - 0 27',
          steps: [{
            move: 'Bd4', claim: 'pinPiece', minCp: 300, reply: 'Qxd4+', hint: 'Look at the long diagonal toward the white rook on a1.',
            text: ['The bishop on d4 attacks the queen and the knight, and the knight is pinned to the rook on a1.', 'The queen cannot take it, because your rook takes the queen.'],
            visuals: { arrows: [['g7', 'd4', 'g']], squares: [['e3', 'r'], ['c3', 'r'], ['a1', 'y']] },
          }],
          done: ['Look for a square where your piece attacks two things and one of them is pinned.'],
        },
      ],
      takeaway: [
        'A piece pinned to something valuable is stuck.',
        'Attack it again, and the pin makes it hard to defend.',
        'Check what is behind the piece before you attack it.',
      ],
    },
    {
      id: 'skewers',
      intro: [
        'A skewer is a pin in reverse.',
        'You attack the more valuable piece, and when it moves, you take the piece behind it.',
        'The most common skewer checks the king, because the king has to move.',
      ],
      scenes: [
        {
          id: 'rook-skewer', role: 'lesson', title: 'Check, then the rook behind',
          fen: '5R2/6pk/8/5KP1/7P/1r3P2/8/8 b - - 2 51',
          steps: [
            {
              move: 'Rxf3+', claim: 'skewer', minCp: 300, reply: 'Kg4',
              text: [
                'Black can take the pawn on f3 with the rook.',
                'That gives check along the f-file.',
                'Behind the white king, on the same file, stands the rook on f8.',
                'The king has to move, and then that rook is attacked.',
              ],
              visuals: { arrows: [['b3', 'f3', 'g']], squares: [['f5', 'r'], ['f8', 'y']], note: 'Red: the king. Yellow: the rook behind it.' },
              refute: {
                'Rb5+': {
                  text: ['That checks the king from the side.', 'The king steps away, and nothing stands behind it.', 'A skewer needs the second piece on the same line as the check.'],
                  reply: 'Kg4',
                },
              },
            },
            {
              move: 'Rxf8',
              text: ['The king stepped aside, so the rook behind it is open.', 'Take it.'],
              visuals: { arrows: [['f3', 'f8', 'g']] },
            },
          ],
          done: ['That is a skewer: attack the big piece, and win what is behind it.', 'The check made sure the king could not stay.'],
        },
        {
          id: 'queen-skewer', role: 'lesson', title: 'Skewering the queen',
          fen: '8/2q2k2/4p1p1/3p4/3P4/4PK2/2p5/7R w - - 2 41',
          steps: [
            {
              move: 'Rh7+', claim: 'skewer', minCp: 300, reply: 'Kf6',
              text: [
                'This is from a real game.',
                'The black king is on f7, and the black queen is on c7, on the same rank.',
                'A rook check along the seventh rank attacks the king.',
                'The king has to leave the rank, and then the queen is attacked.',
              ],
              visuals: { arrows: [['h1', 'h7', 'g']], squares: [['f7', 'r'], ['c7', 'y']], note: 'Red: the king. Yellow: the queen behind it.' },
            },
            {
              move: 'Rxc7', reply: 'c1=Q', replyMargin: 300,
              text: ['The king had to move, so the queen is yours.', 'Take it.'],
              visuals: { arrows: [['h7', 'c7', 'g']] },
            },
            {
              move: 'Rxc1',
              text: ['Black promoted a pawn, but your rook takes the new queen too.'],
              visuals: { arrows: [['c7', 'c1', 'g']] },
            },
          ],
          done: ['A skewer wins the piece behind the king, and here it won two queens.'],
        },
        {
          id: 'find-the-skewer', role: 'test', title: 'Find the skewer',
          ask: ['Black to move.', 'A rook check wins the queen behind the king.', 'Find it.'],
          fen: '8/1p3k2/p1p2p1Q/P7/1P1P2P1/2P3PK/8/4r3 b - - 0 41',
          steps: [{
            move: 'Rh1+', claim: 'skewer', minCp: 300, reply: 'Kg2', hint: 'Look at the h-file.',
            text: ['The rook on h1 checks the king on h3, and the queen on h6 is behind it on the same file.', 'The king moves, and the queen is yours.'],
            visuals: { arrows: [['e1', 'h1', 'g']], squares: [['h3', 'r'], ['h6', 'y']] },
          }],
          done: ['Before every move, look for a king with a piece behind it on the same line.'],
        },
      ],
      takeaway: [
        'Look for the king and a valuable piece on the same line.',
        'Check from the end of the line, so the king has to move.',
        'Then take the piece that was behind it.',
      ],
    },
  ],
};
