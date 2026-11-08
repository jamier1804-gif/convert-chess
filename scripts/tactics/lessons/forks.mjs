// Forks, in the same shape as the endgame lessons: say the idea, let the
// learner try the tempting move that fails, then the move that works, then a
// real game, then a position to solve alone. Text is one sentence per line;
// the player adds "Play X." itself. Everything here is checked by
// scripts/build-teach.mjs against Stockfish.
export default {
  course: 'forks',
  lessons: [
    {
      id: 'knight-forks',
      intro: [
        'A fork is one move that attacks two things at once.',
        'Your opponent can only answer one of the threats, so you win the other.',
        'The knight is the best forking piece, because it attacks in a pattern no other piece uses.',
      ],
      scenes: [
        {
          id: 'check-is-not-a-fork', role: 'experiment', title: 'A check is not a fork',
          fen: 'r3kb2/pp3ppp/8/3N4/8/8/PPP2PPP/2KR4 w - - 0 1',
          steps: [{
            move: 'Nf6+', flawed: true, reply: 'gxf6',
            text: [
              'Your knight on d5 can give check in two places.',
              'Checks feel strong, so try the one on f6 first.',
            ],
            after: [
              'The g-pawn simply takes the knight.',
              'That check attacked the king and nothing else.',
              'A fork needs two targets.',
            ],
            visuals: { arrows: [['d5', 'f6', 'g']], squares: [['g7', 'r']], note: 'Red: the pawn that takes the knight.' },
          }],
        },
        {
          id: 'royal-fork', role: 'lesson', title: 'The royal fork',
          fen: 'r3kb2/pp3ppp/8/3N4/8/8/PPP2PPP/2KR4 w - - 0 1',
          steps: [
            {
              move: 'Nc7+', fork: true, minCp: 400, reply: 'Ke7',
              text: [
                'Now look at the other check, on c7.',
                'From c7 the knight attacks the king on e8 and the rook on a8.',
                'No black pawn guards c7, so nothing can take the knight.',
              ],
              visuals: { arrows: [['d5', 'c7', 'g']], squares: [['e8', 'r'], ['a8', 'r']], note: 'Red: the two targets.' },
              refute: {
                'Nf6+': {
                  text: ['That is the check you just tried.', 'The g-pawn takes it, because it attacks only the king.', 'Find the check that hits the rook as well.'],
                  reply: 'gxf6',
                },
              },
            },
            {
              move: 'Nxa8',
              text: [
                'The king had to answer the check, so the rook was left alone.',
                'Take it.',
              ],
              visuals: { arrows: [['c7', 'a8', 'g']] },
            },
          ],
          done: ['That is a fork: one move, two targets, and they can only save one.', 'When the check is one of the targets, they cannot even choose.'],
        },
        {
          id: 'two-rooks', role: 'lesson', title: 'A fork without check',
          fen: '2r3k1/3r2pp/p3p3/5p2/N1p2P2/P3P1P1/1PR1K2P/8 w - - 2 31',
          steps: [
            {
              move: 'Nb6', fork: true, minCp: 150, reply: 'Rdc7',
              text: [
                'A fork does not need a check.',
                'From b6 the knight attacks the rook on c8 and the rook on d7.',
                'Both rooks are worth more than a knight, so either capture is a good trade for you.',
              ],
              visuals: { arrows: [['a4', 'b6', 'g']], squares: [['c8', 'r'], ['d7', 'r']], note: 'Red: the two rooks.' },
            },
            {
              move: 'Nxc8', reply: 'Rxc8',
              text: [
                'Black defended one rook, so the other one is still loose.',
                'Take the rook that is not defended.',
              ],
              visuals: { arrows: [['b6', 'c8', 'g']] },
            },
          ],
          done: ['You gave up a knight and won a rook, a profit of two points.', 'Forking two rooks is enough, even with no check.'],
        },
        {
          id: 'real-game-queen', role: 'lesson', title: 'From a real game',
          fen: '8/3N4/p7/1p1q1p1k/8/2B5/1P3K2/8 w - - 0 1',
          steps: [
            {
              move: 'Nf6+', fork: true, minCp: 200, reply: 'Kg5',
              text: [
                'This position came from a real game.',
                'Black has just put the queen on d5, where it looks safe.',
                'A knight check from f6 attacks the king on h5 and the queen on d5.',
              ],
              visuals: { arrows: [['d7', 'f6', 'g']], squares: [['h5', 'r'], ['d5', 'r']], note: 'Red: the king and the queen.' },
            },
            {
              move: 'Nxd5',
              text: ['The king has to move, so the queen is lost.', 'Take it.'],
              visuals: { arrows: [['f6', 'd5', 'g']] },
            },
          ],
          done: ['A queen is worth nine points, a knight three.', 'Always check whether your knight can reach a square that attacks the king and the queen.'],
        },
        {
          id: 'find-it', role: 'test', title: 'Find the fork',
          ask: ['Black to move.', 'Your knight can fork two pieces.', 'Find the move.'],
          fen: '8/5r2/2k5/3p2P1/4nP2/P3P3/4K3/1R6 b - - 2 42',
          steps: [{
            move: 'Nc3+', fork: true, minCp: 300, hint: 'Look for a knight check that also attacks the rook on b1.',
            text: ['Nc3 checks the king on e2 and attacks the rook on b1.', 'The king moves, and the rook is yours.'],
            visuals: { arrows: [['e4', 'c3', 'g']], squares: [['e2', 'r'], ['b1', 'r']] },
          }],
          done: ['Before every move, ask where your knight can land to attack two things.'],
        },
      ],
      takeaway: [
        'Look for a square where your knight attacks two things at once.',
        'A fork with check is hardest to answer, because the king must move.',
        'Check that nothing can simply capture the knight on the fork square.',
      ],
    },
    {
      id: 'pawn-forks',
      intro: [
        'A pawn attacks the two squares diagonally in front of it.',
        'If an enemy piece stands on each of those squares, one pawn move attacks both.',
        'Pieces are worth more than a pawn, so the opponent has to lose one of them.',
      ],
      scenes: [
        {
          id: 'opening-pawn-fork', role: 'lesson', title: 'A pawn fork in the opening',
          fen: 'r1bqk1nr/pppn1pbp/3p2p1/4p3/2PPP3/2NBB3/PP3PPP/R2QK1NR b KQkq - 1 6',
          steps: [
            {
              move: 'exd4', fork: true, minCp: 250, reply: 'Bxd4',
              text: [
                'Black can take the pawn on d4.',
                'A pawn on d4 attacks the squares c3 and e3.',
                'A knight stands on c3 and a bishop on e3.',
                'Both are worth more than a pawn.',
              ],
              visuals: { arrows: [['e5', 'd4', 'g']], squares: [['c3', 'r'], ['e3', 'r']], note: 'Red: the two pieces it attacks.' },
            },
            {
              move: 'Bxd4', replyMargin: 200,
              text: [
                'White took the pawn with the bishop, which saved it.',
                'Now take that bishop with yours.',
                'The white queen cannot take back, because the bishop on d3 is in its way.',
              ],
              visuals: { arrows: [['g7', 'd4', 'g']], squares: [['d3', 'b']], note: 'Blue: the bishop that blocks the queen.' },
            },
          ],
          done: ['You won a whole piece for a pawn.', 'A pawn is the cheapest forking piece, so a pawn fork wins the most.'],
        },
        {
          id: 'endgame-pawn-fork', role: 'lesson', title: 'A pawn fork with check',
          fen: '8/p7/7p/P5p1/1r1k4/3B4/2PK1PPP/8 w - - 0 41',
          steps: [
            {
              move: 'c3+', fork: true, minCp: 300, reply: 'Kc5',
              text: [
                'This is from a real game.',
                'The black rook is on b4 and the black king on d4.',
                'A pawn on c3 would attack both of them.',
                'The king cannot take it, because your king on d2 guards c3.',
              ],
              visuals: { arrows: [['c2', 'c3', 'g']], squares: [['b4', 'r'], ['d4', 'r'], ['d2', 'b']], note: 'Blue: your king guards the pawn.' },
            },
            {
              move: 'cxb4+',
              text: ['The king had to move, so the rook is left behind.', 'Take it.'],
              visuals: { arrows: [['c3', 'b4', 'g']] },
            },
          ],
          done: ['A pawn fork with check is almost impossible to answer.', 'Before you play it, check that the pawn is safe on its new square.'],
        },
        {
          id: 'find-the-pawn-fork', role: 'test', title: 'Find the pawn fork',
          ask: ['Black to move.', 'One pawn move attacks two white pieces.', 'Find it.'],
          fen: '5rk1/5pp1/8/4Q1K1/7P/5P2/6P1/8 b - - 0 45',
          steps: [{
            move: 'f6+', fork: true, minCp: 250, reply: 'Kf4', hint: 'Look at the pawn in front of the king.',
            text: ['The pawn on f6 attacks the king on g5 and the queen on e5.', 'The king moves, and the queen falls.'],
            visuals: { arrows: [['f7', 'f6', 'g']], squares: [['g5', 'r'], ['e5', 'r']] },
          }],
          done: ['Before every move, look at the squares diagonally in front of each of your pawns.'],
        },
      ],
      takeaway: [
        'Look at the two squares diagonally in front of every pawn.',
        'If enemy pieces stand on both, a pawn push forks them.',
        'Make sure the pawn is safe where it lands.',
      ],
    },
    {
      id: 'queen-forks',
      intro: [
        'The queen attacks along ranks, files and diagonals, so it can fork from far away.',
        'The most common queen fork is a check that also attacks a loose piece.',
        'The king has to answer the check, so you take the other piece.',
      ],
      scenes: [
        {
          id: 'check-only', role: 'experiment', title: 'A check is not a fork',
          fen: '1kb5/4Qp2/p3p3/1p1pq3/8/1P6/P1P2R2/2K5 b - - 2 36',
          steps: [{
            move: 'Qa1+', flawed: true, reply: 'Kd2',
            text: [
              'Black can check the king on c1 from a1.',
              'A check feels forcing, so try it first.',
            ],
            after: [
              'The king steps to d2 and nothing is lost.',
              'That check attacked the king and nothing else.',
              'Look for a check that attacks a second piece.',
            ],
            visuals: { arrows: [['e5', 'a1', 'g']] },
          }],
        },
        {
          id: 'check-and-rook', role: 'lesson', title: 'Check and a loose piece',
          fen: '1kb5/4Qp2/p3p3/1p1pq3/8/1P6/P1P2R2/2K5 b - - 2 36',
          steps: [
            {
              move: 'Qe1+', fork: true, minCp: 300, reply: 'Kb2',
              text: [
                'Now try the check on e1.',
                'From e1 the queen attacks the king on c1 along the first rank.',
                'It also attacks the rook on f2.',
                'The white queen cannot take on e1, because the pawn on e6 blocks the e-file.',
              ],
              visuals: { arrows: [['e5', 'e1', 'g']], squares: [['c1', 'r'], ['f2', 'r'], ['e6', 'b']], note: 'Blue: the pawn that shields the queen.' },
              refute: {
                'Qa1+': {
                  text: ['That is the check you just tried.', 'The king steps to d2 and you have won nothing.', 'Pick the check that attacks the rook too.'],
                  reply: 'Kd2',
                },
              },
            },
            {
              move: 'Qxf2+',
              text: ['The king moved, so the rook is free.', 'Take it, with check.'],
              visuals: { arrows: [['e1', 'f2', 'g']] },
            },
          ],
          done: ['A queen fork is a check plus a loose piece.', 'Look at every check you have, and ask what else it attacks.'],
        },
        {
          id: 'across-the-board', role: 'lesson', title: 'From across the board',
          fen: 'rn1qkb1r/1p3ppp/p2p4/3BP3/3P4/8/PP3PPP/R1BQK2R b KQkq - 0 11',
          steps: [
            {
              move: 'Qa5+', fork: true, minCp: 250, reply: 'Bd2',
              text: [
                'This is from a real game.',
                'The black queen is on d8, far from the white king.',
                'On a5 she checks the king on e1 along the diagonal.',
                'On a5 she also attacks the bishop on d5 along the fifth rank, and nothing defends it.',
              ],
              visuals: { arrows: [['d8', 'a5', 'g']], squares: [['e1', 'r'], ['d5', 'r']], note: 'Red: the king and the bishop.' },
            },
            {
              move: 'Qxd5',
              text: ['White blocked the check, but the bishop is still hanging.', 'Take it.'],
              visuals: { arrows: [['a5', 'd5', 'g']] },
            },
          ],
          done: ['The queen crossed the whole board to make the fork.', 'Queens fork from a distance, so look at every diagonal and file.'],
        },
        {
          id: 'find-the-queen-fork', role: 'test', title: 'Find the queen fork',
          ask: ['White to move.', 'A queen check also attacks a second piece.', 'Find it.'],
          fen: '3r3k/pp4q1/3P4/8/PP1Q4/8/2N3P1/6K1 w - - 1 45',
          steps: [{
            move: 'Qh4+', fork: true, minCp: 400, reply: 'Kg8', hint: 'Look for a check that also hits the rook on d8.',
            text: ['The queen on h4 checks the king along the h-file and attacks the rook on d8 along the diagonal.', 'The king moves, and the rook is yours.'],
            visuals: { arrows: [['d4', 'h4', 'g']], squares: [['h8', 'r'], ['d8', 'r']] },
          }],
          done: ['Before every move, list your checks and see what else each one attacks.'],
        },
      ],
      takeaway: [
        'List every check you have.',
        'For each one, ask what else the queen attacks from there.',
        'Make sure nothing can capture the queen on the fork square.',
      ],
    },
    {
      id: 'bishop-rook-forks',
      intro: [
        'A bishop forks along diagonals, and a rook along ranks and files.',
        'Two enemy pieces on lines that meet at one square are a target.',
        'A fork with check is the strongest, because the king has to move.',
      ],
      scenes: [
        {
          id: 'attack-one', role: 'experiment', title: 'Attacking one piece is not a fork',
          fen: '8/4bkpp/8/R7/5n2/5P2/1P5P/5K2 w - - 3 34',
          steps: [{
            move: 'Re5', flawed: true, reply: 'Bd6',
            text: [
              'Your rook can attack the bishop on e7 from e5.',
              'Attacking a piece feels good, so try it.',
            ],
            after: [
              'The king guards the bishop, and Black simply moves it.',
              'You attacked one piece, and it was defended.',
              'A fork attacks two.',
            ],
            visuals: { arrows: [['a5', 'e5', 'g']], squares: [['e7', 'r']] },
          }],
        },
        {
          id: 'rook-on-a-file', role: 'lesson', title: 'A rook fork',
          fen: '8/4bkpp/8/R7/5n2/5P2/1P5P/5K2 w - - 3 34',
          steps: [
            {
              move: 'Rf5+', fork: true, minCp: 350, reply: 'Ke6',
              text: [
                'Now put the rook on f5.',
                'It checks the king on f7 along the f-file.',
                'It also attacks the knight on f4, which is on the same file.',
                'Nothing can capture the rook there.',
              ],
              visuals: { arrows: [['a5', 'f5', 'g']], squares: [['f7', 'r'], ['f4', 'r']], note: 'Red: the king and the knight.' },
              refute: {
                'Re5': {
                  text: ['That is the move you just tried.', 'It attacks one defended piece, so Black just moves it.', 'Find the square that attacks two things.'],
                  reply: 'Bd6',
                },
              },
            },
            {
              move: 'Rxf4',
              text: ['The king stepped aside, so the knight is free.', 'Take it.'],
              visuals: { arrows: [['f5', 'f4', 'g']] },
            },
          ],
          done: ['A rook forks along a file or a rank.', 'Here the king and the knight stood on the same file.'],
        },
        {
          id: 'protected-bishop', role: 'lesson', title: 'A protected fork',
          fen: 'r1bq4/1p1kbp2/p1p1p2Q/3pP3/4P3/2N5/PPP2P2/2KR1B2 b - - 1 19',
          steps: [
            {
              move: 'Bg5+', fork: true, minCp: 300, reply: 'Qxg5', replyMargin: 80,
              text: [
                'This is from a real game.',
                'A bishop on g5 checks the king on c1 along the diagonal.',
                'It also attacks the queen on h6.',
                'The bishop is protected by your queen on d8.',
              ],
              visuals: { arrows: [['e7', 'g5', 'g']], squares: [['c1', 'r'], ['h6', 'r'], ['d8', 'b']], note: 'Blue: your queen protects the bishop.' },
            },
            {
              move: 'Qxg5+',
              text: ['White took the bishop, because the queen was attacked.', 'Take the queen back.'],
              visuals: { arrows: [['d8', 'g5', 'g']] },
            },
          ],
          done: ['You gave a bishop for a queen.', 'A forking piece that is protected is far stronger, because capturing it costs them more.'],
        },
        {
          id: 'find-the-fork', role: 'test', title: 'Find the bishop fork',
          ask: ['White to move.', 'Your bishop can fork two pieces.', 'Find the move.'],
          fen: '3r4/pp6/2p5/2P4p/1P1B3k/P3P3/4K3/8 w - - 0 47',
          steps: [{
            move: 'Bf6+', fork: true, minCp: 350, reply: 'Kg4', hint: 'Look for a bishop check that also hits the rook on d8.',
            text: ['The bishop on f6 checks the king along the diagonal and attacks the rook on d8.', 'The king moves, and the rook is yours.'],
            visuals: { arrows: [['d4', 'f6', 'g']], squares: [['h4', 'r'], ['d8', 'r']] },
          }],
          done: ['Before every move, look for a square where your bishop or rook attacks two things.'],
        },
      ],
      takeaway: [
        'Look for two enemy pieces on lines that meet at one square.',
        'A check as one of the two targets leaves them no choice.',
        'If your forking piece is protected, even a capture costs them.',
      ],
    },
  ],
};
