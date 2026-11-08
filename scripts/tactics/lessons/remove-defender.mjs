// Taking the defender: see forks.mjs for the format and what is checked.
export default {
  course: 'remove-defender',
  lessons: [
    {
      id: 'take-the-defender',
      intro: [
        'Many pieces look safe only because something else is defending them.',
        'If you capture or chase away the defender, the piece it was guarding is left alone.',
        'Before you grab a piece, ask what is holding it up.',
      ],
      scenes: [
        {
          id: 'the-knight-that-guards', role: 'experiment', title: 'The tempting capture',
          fen: '6k1/1p4p1/3p3p/1Pp1p3/1rb1P3/5P1P/3N2P1/1R5K w - - 1 36',
          steps: [{
            move: 'Nxc4', flawed: true, reply: 'Rxb1+',
            text: [
              'Your knight on d2 attacks the bishop on c4.',
              'Free bishops are hard to resist, so take it.',
            ],
            after: [
              'The knight on d2 was guarding your rook on b1.',
              'Once it left, the black rook took yours, with check.',
              'You won a bishop and lost a rook.',
            ],
            visuals: { arrows: [['d2', 'c4', 'g']], squares: [['b1', 'r'], ['b4', 'y']], note: 'Red: the rook that loses its guard. Yellow: the rook that takes it.' },
          }],
        },
        {
          id: 'rook-takes-the-guard', role: 'lesson', title: 'Take the guard first',
          fen: '6k1/1p4p1/3p3p/1Pp1p3/1rb1P3/5P1P/3N2P1/1R5K w - - 1 36',
          steps: [
            {
              move: 'Rxb4', claim: 'removeDefender', minCp: 250, reply: 'cxb4',
              text: [
                'Now ask who is holding the bishop on c4 up.',
                'It is the black rook on b4, which defends it along the fourth rank.',
                'Take that rook first with yours.',
              ],
              visuals: { arrows: [['b1', 'b4', 'g']], squares: [['c4', 'r'], ['b4', 'y']], note: 'Red: the bishop. Yellow: its defender.' },
              refute: {
                'Nxc4': {
                  text: ['That is the capture you just tried.', 'It leaves your own rook without a guard, and Black takes it with check.', 'Take the defender first.'],
                  reply: 'Rxb1+',
                },
              },
            },
            {
              move: 'Nxc4',
              text: ['Black took back with the pawn, so nothing defends the bishop any more.', 'Now take it.'],
              visuals: { arrows: [['d2', 'c4', 'g']] },
            },
          ],
          done: ['You traded rooks, then won a bishop for nothing.', 'The bishop was only safe because of its defender.'],
        },
        {
          id: 'queen-takes-the-knight', role: 'lesson', title: 'Taking a guard with a rook',
          fen: '6k1/5pr1/p7/1p1qp3/P7/2Pp1NR1/3Q1P2/5K2 b - - 1 41',
          steps: [
            {
              move: 'Rxg3', claim: 'removeDefender', minCp: 300, reply: 'fxg3',
              text: [
                'This is from a real game.',
                'Your queen on d5 attacks the knight on f3.',
                'The knight is defended by the rook on g3.',
                'Take the defender with your rook.',
              ],
              visuals: { arrows: [['g7', 'g3', 'g']], squares: [['f3', 'r'], ['g3', 'y']], note: 'Red: the knight. Yellow: its defender.' },
            },
            {
              move: 'Qxf3+',
              text: ['White took back, but the knight has lost its defender.', 'Take it, with check.'],
              visuals: { arrows: [['d5', 'f3', 'g']] },
            },
          ],
          done: ['A rook for a rook, and then a free knight with check.', 'You won because you took the guard first.'],
        },
        {
          id: 'find-the-defender', role: 'test', title: 'Find the defender',
          ask: ['Black to move.', 'A white piece is only safe because of its defender.', 'Take the defender.'],
          fen: '8/5ppk/4p2p/p2pP3/1r1N3P/1q6/2RQ1PPK/8 b - - 9 35',
          steps: [{
            move: 'Rxd4', claim: 'removeDefender', minCp: 300, reply: 'Qxd4', hint: 'The knight on d4 is guarding something.',
            text: ['The knight on d4 was guarding the rook on c2.', 'After the queen takes back, nothing guards it.'],
            visuals: { arrows: [['b4', 'd4', 'g']], squares: [['c2', 'r'], ['d4', 'y']] },
          }, {
            move: 'Qxc2',
            text: ['The rook on c2 has lost its guard, so take it.'],
            visuals: { arrows: [['b3', 'c2', 'g']] },
          }],
          done: ['Before every move, ask what each enemy piece is defended by.'],
        },
      ],
      takeaway: [
        'Look at a piece you want to win, and ask what defends it.',
        'Take or chase away that defender first.',
        'Check that your own pieces are not relying on the same guard.',
      ],
    },
  ],
};
