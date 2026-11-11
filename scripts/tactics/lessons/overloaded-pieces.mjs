// Overloaded pieces: see forks.mjs for the format and what is checked. Positions are from the Lichess puzzle database (CC0).
export default {
  course: 'overloaded-pieces',
  lessons: [
    {
      id: 'two-jobs',
      intro: [
        'Some defenders are doing two jobs at once.',
        'A piece can only be in one place, so it cannot do both if you make it choose.',
        'Make it do one job, and the other one is left undone.',
      ],
      scenes: [
        {
          id: 'rook-on-c1', role: 'lesson', title: 'One rook, two jobs',
          fen: '8/p1Q1ppk1/1p1q2p1/3r3p/1P6/P3P2P/5PP1/2R3K1 b - - 4 28',
          steps: [
            {
              move: 'Rd1+', claim: 'overloaded', minCp: 300, reply: 'Rxd1',
              text: [
                'The white rook on c1 has two jobs.',
                'It guards the queen on c7 up the c-file.',
                'It also guards d1, so your rook cannot check there for free.',
                'Check on d1 anyway.',
              ],
              visuals: { arrows: [['d5', 'd1', 'g']], squares: [['c1', 'y'], ['c7', 'r']], note: 'Yellow: the rook with two jobs. Red: the queen it guards.' },
            },
            {
              move: 'Qxc7',
              text: ['The rook took on d1, so it has left the c-file.', 'Nothing guards the queen now. Take it.'],
              visuals: { arrows: [['d6', 'c7', 'g']] },
            },
          ],
          done: ['You gave a rook and won a queen.', 'The rook could not guard d1 and c7 at the same time.'],
        },
        {
          id: 'rook-on-e2', role: 'lesson', title: 'Pull it along the rank',
          fen: '8/5r1k/q3Q1p1/2P4p/P6P/6P1/2P1R2K/8 b - - 2 52',
          steps: [
            {
              move: 'Rf2+', claim: 'overloaded', minCp: 150, reply: 'Rxf2',
              text: [
                'The queens face each other on the sixth rank.',
                'The white queen is guarded by the rook on e2, up the e-file.',
                'That rook also guards f2, next to the king.',
                'Check on f2.',
              ],
              visuals: { arrows: [['f7', 'f2', 'g']], squares: [['e2', 'y'], ['e6', 'r']], note: 'Yellow: the rook with two jobs. Red: the queen it guards.' },
            },
            {
              move: 'Qxe6',
              text: ['The rook had to take on f2.', 'It no longer guards the queen. Take it.'],
              visuals: { arrows: [['a6', 'e6', 'g']] },
            },
          ],
          done: ['A rook for a queen again.', 'Look for the piece that guards the piece you want, and ask what else it guards.'],
        },
        {
          id: 'knight-check', role: 'test', title: 'Find the overload',
          ask: ['White to move.', 'One black rook is guarding two things.', 'Make it choose.'],
          fen: '2r5/6k1/p1r1ppnp/1pNp4/1P1P2P1/P1R2P2/5K2/2R5 w - - 2 45',
          steps: [{
            move: 'Nxe6+', claim: 'overloaded', minCp: 250, reply: 'Rxe6', hint: 'The rook on c6 guards the rook on c8. What else does it guard?',
            text: ['The rook on c6 was guarding both e6 and the rook on c8.', 'It took the knight, so it left the c-file.'],
            visuals: { arrows: [['c5', 'e6', 'g']], squares: [['c6', 'y'], ['c8', 'r']] },
          }, {
            move: 'Rxc8',
            text: ['Now the rook on c8 has no guard. Take it.'],
            visuals: { arrows: [['c3', 'c8', 'g']] },
          }],
          done: ['You won a pawn and a whole rook.'],
        },
        {
          id: 'back-rank-check', role: 'test', title: 'Two jobs on the back rank',
          ask: ['Black to move.', 'Your queen on d2 attacks the white queen on b4.', 'What stops you taking it?'],
          fen: '4r1k1/2p2pp1/5p1p/P2P4/1Q6/5B2/3q2PP/1R4K1 b - - 2 24',
          steps: [{
            move: 'Re1+', claim: 'overloaded', minCp: 300, reply: 'Rxe1', hint: 'The rook on b1 guards the queen. It also guards the back rank.',
            text: ['The rook on b1 guards both the queen on b4 and the back rank.', 'It has to take your rook on e1.'],
            visuals: { arrows: [['e8', 'e1', 'g']], squares: [['b1', 'y'], ['b4', 'r']] },
          }, {
            move: 'Qxb4',
            text: ['The rook has left the b-file. Take the queen.'],
            visuals: { arrows: [['d2', 'b4', 'g']] },
          }],
          done: ['When a piece guards two things, attack one of them with a check or a capture.'],
        },
      ],
      takeaway: [
        'For each enemy defender, list everything it guards.',
        'If it guards two things, force it to deal with one of them.',
        'A check or a capture works best, because it cannot be ignored.',
      ],
    },
  ],
};
