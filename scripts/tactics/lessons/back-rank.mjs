// Back-rank mates: see forks.mjs for the format and what is checked.
export default {
  course: 'back-rank',
  lessons: [
    {
      id: 'back-rank-1',
      intro: [
        'A back-rank mate checks a king that is trapped behind its own pawns.',
        'The pawns in front of the king take away its escape squares.',
        'A rook or queen checks along the back rank, and the king has nowhere to go.',
      ],
      scenes: [
        {
          id: 'rook-takes-rook', role: 'lesson', title: 'Take with mate',
          fen: '3k1r2/pp2r3/7p/3P2p1/1PPb2Q1/P7/6PP/5R1K b - - 0 30',
          steps: [{
            move: 'Rxf1#', claim: 'checkmate', minCp: 5000,
            text: [
              'This is from a real game.',
              'The white king on h1 is trapped behind its own pawns on g2 and h2.',
              'Your rook on f8 can take the rook on f1, and that is check.',
              'The king cannot move forward, and nothing can capture your rook.',
            ],
            visuals: { arrows: [['f8', 'f1', 'g']], squares: [['h1', 'r'], ['g2', 'b'], ['h2', 'b']], note: 'Blue: the pawns that trap the king.' },
          }],
          done: ['Checkmate.', 'The king\'s own pawns did half the work.'],
        },
        {
          id: 'boxed-in-by-its-own-queen', role: 'lesson', title: 'Boxed in by its own pieces',
          fen: '1k1r1b1r/qpp3pp/4Qp2/8/8/2P3N1/PP3PP1/2KR1B2 w - - 0 19',
          steps: [{
            move: 'Rxd8#', claim: 'checkmate', minCp: 5000,
            text: [
              'This is from a real game.',
              'The black king on b8 is boxed in by its own queen on a7 and the pawns on b7 and c7.',
              'Your rook on d1 can take the rook on d8, and that is check.',
              'The rook on h8 cannot take back, because its own bishop on f8 is in the way.',
            ],
            visuals: { arrows: [['d1', 'd8', 'g']], squares: [['b8', 'r'], ['f8', 'b']], note: 'Blue: the bishop that blocks the other rook.' },
          }],
          done: ['Checkmate.', 'It is not only pawns that trap a king. Any piece of its own can.'],
        },
        {
          id: 'find-the-back-rank-mate', role: 'test', title: 'Find the mate',
          ask: ['Black to move.', 'The white king cannot escape along the first rank.', 'Find the checkmate.'],
          fen: '6k1/2R2pp1/p5bp/3P4/3qPQ2/5P2/6PP/1N5K b - - 0 33',
          steps: [{
            move: 'Qd1#', claim: 'checkmate', minCp: 5000, hint: 'Check along the first rank.',
            text: ['The queen on d1 checks along the first rank.', 'The king is stuck behind the pawns on g2 and h2, and nothing can block.'],
            visuals: { arrows: [['d4', 'd1', 'g']], squares: [['h1', 'r']] },
          }],
          done: ['Before every move, check whether the enemy king has room to move.'],
        },
      ],
      takeaway: [
        'Ask whether the enemy king has any escape squares.',
        'If its own pawns and pieces trap it, a check along the back rank is mate.',
        'Make sure nothing can block the check or capture the checking piece.',
      ],
    },
    {
      id: 'back-rank-2',
      intro: [
        'Sometimes the back-rank check is not mate yet, because a piece can block it.',
        'Then you check again by taking the blocker.',
        'The blocking piece has nowhere safe to stand, so the second check is mate.',
      ],
      scenes: [
        {
          id: 'grab-the-queen', role: 'experiment', title: 'Material or mate?',
          fen: '6k1/5ppp/Rq2p3/8/1n1P4/4P1P1/3rBPKP/1r6 w - - 0 27',
          steps: [{
            move: 'Rxb6', flawed: true, reply: 'g6',
            text: [
              'Your rook on a6 can take the black queen.',
              'Taking a queen is hard to resist, so try it.',
            ],
            after: [
              'That leaves you with a rook and a bishop against two rooks and a knight.',
              'Black simply makes room for the king with g6, and is winning.',
              'Look for a check before you take material.',
            ],
            visuals: { arrows: [['a6', 'b6', 'g']], squares: [['b6', 'r']] },
          }],
        },
        {
          id: 'block-with-the-queen', role: 'lesson', title: 'The block that fails',
          fen: '6k1/5ppp/Rq2p3/8/1n1P4/4P1P1/3rBPKP/1r6 w - - 0 27',
          steps: [
            {
              move: 'Ra8+', minCp: 5000, reply: 'Qb8',
              text: [
                'Now look at the back rank instead.',
                'The black king on g8 is trapped behind its pawns on f7, g7 and h7.',
                'A rook check on a8 has only one answer: the queen has to block on b8.',
              ],
              visuals: { arrows: [['a6', 'a8', 'g']], squares: [['g8', 'r'], ['b8', 'y']], note: 'Yellow: the only square where Black can block.' },
              refute: {
                'Rxb6': {
                  text: ['That is the capture you just tried.', 'It wins the queen, but you are still behind in material.', 'Check on the back rank first.'],
                  reply: 'g6',
                },
              },
            },
            {
              move: 'Rxb8#', claim: 'checkmate', minCp: 5000,
              text: ['The queen blocked, so take her with the rook.', 'It is check again, and this time nothing can stop it.'],
              visuals: { arrows: [['a8', 'b8', 'g']] },
            },
          ],
          done: ['Checkmate.', 'The block failed because your rook could simply take the blocker.'],
        },
        {
          id: 'block-with-the-knight', role: 'lesson', title: 'Blocking with a knight',
          fen: 'rn4k1/pp3ppp/5n2/8/1P6/P2PbN1P/N3BqP1/1KRb3R w - - 0 20',
          steps: [
            {
              move: 'Rc8+', minCp: 5000, reply: 'Ne8',
              text: [
                'This is from a real game.',
                'The black king on g8 has no escape, because of its pawns on f7, g7 and h7.',
                'Check on c8. The rook on a8 cannot take, because the knight on b8 blocks it.',
                'Only the knight from f6 can block, on e8.',
              ],
              visuals: { arrows: [['c1', 'c8', 'g']], squares: [['g8', 'r'], ['b8', 'b']], note: 'Blue: the knight that stops the rook on a8 taking.' },
            },
            {
              move: 'Rxe8#', claim: 'checkmate', minCp: 5000,
              text: ['Take the knight that blocked.', 'The rook on a8 is still stuck behind its own knight, so nothing can take back.'],
              visuals: { arrows: [['c8', 'e8', 'g']] },
            },
          ],
          done: ['Checkmate.', 'Before you check, ask which pieces can block, and whether you can take the blocker.'],
        },
        {
          id: 'find-the-mate-in-two', role: 'test', title: 'Find the mate in two',
          ask: ['White to move.', 'Take a rook with check, and the next move is mate.', 'Find the first move.'],
          fen: 'r5k1/5ppp/8/4p3/p7/3bpQP1/5PKP/2r5 w - - 0 29',
          steps: [{
            move: 'Qxa8+', minCp: 5000, reply: 'Rc8', hint: 'Take the rook on a8.',
            text: ['The queen takes the rook with check.', 'Black can only block with the rook, and then you take it, with mate.'],
            visuals: { arrows: [['f3', 'a8', 'g']], squares: [['g8', 'r']] },
          }, {
            move: 'Qxc8#', claim: 'checkmate', minCp: 5000,
            text: ['The rook blocked, so the queen takes it.'],
            visuals: { arrows: [['a8', 'c8', 'g']] },
          }],
          done: ['Before every move, ask what the enemy can block with.'],
        },
      ],
      takeaway: [
        'If the king is trapped, check on the back rank.',
        'Work out what can block, and take the blocker with check.',
        'Back-rank mates beat material, so look for them before you capture.',
      ],
    },
    {
      id: 'back-rank-3',
      intro: [
        'Some back-rank mates need a sacrifice.',
        'You give up a piece to drag a defender off the back rank.',
        'When the last defender has gone, the final check is mate.',
      ],
      scenes: [
        {
          id: 'double-rooks', role: 'lesson', title: 'Two rooks, one defender after another',
          fen: '1k2r3/ppp2ppp/2nr4/q7/P4nB1/1P6/5PPP/3RR1K1 w - - 0 22',
          steps: [
            {
              move: 'Rxe8+', minCp: 5000, reply: 'Nd8',
              text: [
                'This is from a real game.',
                'The black king on b8 has no way out except along the back rank.',
                'Take the rook on e8 with check.',
                'Black has to block with the knight on d8.',
              ],
              visuals: { arrows: [['e1', 'e8', 'g']], squares: [['b8', 'r']] },
            },
            {
              move: 'Rxd8+', reply: 'Rxd8',
              text: ['Take the knight, again with check.', 'Black\'s rook on d6 must take, because the king has no other answer.'],
              visuals: { arrows: [['e8', 'd8', 'g']], squares: [['d6', 'y']], note: 'Yellow: the rook that has to take.' },
            },
            {
              move: 'Rxd8#', claim: 'checkmate', minCp: 5000,
              text: ['Your second rook takes the black rook, up the open d-file.', 'That is mate.'],
              visuals: { arrows: [['d1', 'd8', 'g']] },
            },
          ],
          done: ['Checkmate.', 'Each check dragged a defender onto the back rank, and each one was taken.'],
        },
        {
          id: 'queen-sacrifice', role: 'lesson', title: 'Sacrificing the queen',
          fen: '2r3k1/5ppp/p3p3/1p6/1P2q3/P6P/2r2QP1/1R3R1K w - - 2 27',
          steps: [
            {
              move: 'Qxf7+', minCp: 5000, reply: 'Kh8',
              text: [
                'This is from a real game.',
                'The black king on g8 is trapped behind its pawns, and the rook on c8 guards the back rank.',
                'Take the pawn on f7 with the queen.',
                'The rook on f1 protects the queen, so the king cannot take it.',
              ],
              visuals: { arrows: [['f2', 'f7', 'g']], squares: [['g8', 'r'], ['c8', 'y'], ['f1', 'b']], note: 'Yellow: the guard of the back rank. Blue: the rook that protects your queen.' },
            },
            {
              move: 'Qf8+', reply: 'Rxf8',
              text: ['Now give the queen away.', 'The rook on c8 has to take her, and that pulls it off the back-rank guard.'],
              visuals: { arrows: [['f7', 'f8', 'g']], squares: [['c8', 'y']] },
            },
            {
              move: 'Rxf8#', claim: 'checkmate', minCp: 5000,
              text: ['Your rook takes the rook, and the king has no square.'],
              visuals: { arrows: [['f1', 'f8', 'g']] },
            },
          ],
          done: ['Checkmate.', 'Giving up the queen was worth it, because it was the only way to remove the last defender.'],
        },
        {
          id: 'find-the-sacrifice', role: 'test', title: 'Find the sacrifice',
          ask: ['Black to move.', 'Check with the rook, and let White take it. Then mate.', 'Find the first move.'],
          fen: '8/p4p2/1p3k2/5P2/8/2R5/PP3R1r/K7 b - - 0 34',
          steps: [{
            move: 'Rh1+', minCp: 5000, reply: 'Rf1', hint: 'Check along the first rank.',
            text: ['The rook on h1 checks the king, and the white rook has to block on f1.'],
            visuals: { arrows: [['h2', 'h1', 'g']], squares: [['a1', 'r']] },
          }, {
            move: 'Rxf1+', reply: 'Rc1',
            text: ['Take the blocker, with check again.'],
            visuals: { arrows: [['h1', 'f1', 'g']] },
          }, {
            move: 'Rxc1#', claim: 'checkmate', minCp: 5000,
            text: ['The last white rook has to block, and your rook takes it with mate.'],
            visuals: { arrows: [['f1', 'c1', 'g']] },
          }],
          done: ['Before every move, count what the enemy king has left to defend with.'],
        },
      ],
      takeaway: [
        'If the king has no escape, count its defenders.',
        'Sacrifice to pull a defender off the back rank.',
        'Each check should leave the enemy only one answer.',
      ],
    },
  ],
};
