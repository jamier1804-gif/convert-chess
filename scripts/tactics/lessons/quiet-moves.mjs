// Quiet moves: see pawn-structure.mjs. These are the moves that make no threat on their own and win because of where the piece lands.
export default {
  course: 'quiet-moves',
  lessons: [
    {
      id: 'knight-to-outpost',
      intro: [
        'A quiet move does not capture and does not give check.',
        'It improves a piece, and the improvement is what wins.',
        'A knight on an outpost is the classic example: no pawn can chase it, and it attacks the squares around it.',
      ],
      scenes: [
        {
          id: 'knight-to-g6', role: 'lesson', title: 'The knight on g6',
          fen: '6k1/6p1/4p2p/1n1pP2P/2pP1Q1N/1pP3P1/1nq2P1K/8 w - - 0 44',
          steps: [
            {
              move: 'Ng6', features: [['outposts', 'w', 'g6']], reply: 'Qf5', replyMargin: 150,
              text: [
                'This is from a real game.',
                'The square g6 is an outpost: your pawn on h5 supports it, and no black pawn can attack it.',
                'From g6 the knight attacks e7, f8 and h8, all around the black king.',
              ],
              visuals: { arrows: [['h4', 'g6', 'g']], squares: [['g6', 'b'], ['h5', 'b'], ['e7', 'y']], note: 'Blue: the outpost and its support. Yellow: a square the knight attacks.' },
            },
            {
              move: 'Ne7+', reply: 'Kh8',
              text: ['Black\'s queen went to f5.', 'The knight checks the king from e7, and attacks the queen on f5 as well.'],
              visuals: { arrows: [['g6', 'e7', 'g']], squares: [['g8', 'r'], ['f5', 'r']] },
            },
            {
              move: 'Nxf5',
              text: ['The king moved, so the queen is lost.', 'Take it.'],
              visuals: { arrows: [['e7', 'f5', 'g']] },
            },
          ],
          done: ['A quiet knight move led to winning the queen.', 'The outpost kept the knight safe, and from there it could fork the king and the queen.'],
        },
        {
          id: 'find-the-white-knight-move', role: 'test', title: 'Find the knight move',
          ask: ['White to move.', 'Put the knight on a square no black pawn can attack.', 'Find it.'],
          fen: '6k1/pp1r1p2/6p1/8/4P1p1/2Nb4/PP4P1/2KR4 w - - 2 31',
          steps: [{
            move: 'Nd5', features: [['outposts', 'w', 'd5']], hint: 'It is in front of your pawn on e4.',
            text: ['The knight on d5 is supported by the pawn on e4, and no black pawn can attack it.', 'From there it threatens Nf6+, a fork of the king and the rook on d7.'],
            visuals: { arrows: [['c3', 'd5', 'g']], squares: [['d5', 'b'], ['e4', 'b'], ['f6', 'y']], note: 'Yellow: the fork square.' },
          }],
          done: ['Before every move, look for a square in front of your pawn that no enemy pawn can reach.'],
        },
        {
          id: 'find-the-black-knight-move', role: 'test', title: 'Find the knight move for Black',
          ask: ['Black to move.', 'Your knight on c5 has few squares.', 'Find the square where no white pawn can chase it.'],
          fen: '8/1p1k1p2/1q2p3/p1npP3/P4P1R/8/6PP/3Q1N1K b - - 0 26',
          steps: [{
            move: 'Ne4', features: [['outposts', 'b', 'e4']], hint: 'It is next to your pawn on d5.',
            text: ['The knight on e4 is supported by the pawn on d5, and no white pawn can attack it.', 'From there it threatens Nf2+, a fork of the king on h1 and the queen on d1.'],
            visuals: { arrows: [['c5', 'e4', 'g']], squares: [['e4', 'b'], ['d5', 'b'], ['f2', 'y']], note: 'Yellow: the fork square.' },
          }],
          done: ['A knight with few squares should head for an outpost.'],
        },
      ],
      takeaway: [
        'Look for a square your pawn supports and no enemy pawn can attack.',
        'Bring a knight there, even if it takes two moves.',
        'The move may be quiet, but the threats come after it.',
      ],
    },
    {
      id: 'rook-to-open-file',
      intro: [
        'A rook belongs on an open file.',
        'Putting it there is a quiet move, but it creates threats along the file, especially on the back ranks.',
        'Doubling a second rook behind the first makes the threats much harder to meet.',
      ],
      scenes: [
        {
          id: 'double-on-the-h-file', role: 'lesson', title: 'Double rooks on the h-file',
          fen: '1r6/pp2Rpk1/6p1/8/7r/2P5/PP3PP1/1R4K1 b - - 1 29',
          steps: [
            {
              move: 'Rbh8', features: [['openFiles', null, 'h']], reply: 'Kf1',
              text: [
                'This is from a real game.',
                'The h-file is open, and your rook on h4 is already on it.',
                'Bring the other rook to h8, behind it.',
                'Now Rh1+ is a threat.',
              ],
              visuals: { arrows: [['b8', 'h8', 'g']], squares: [['h4', 'b'], ['b1', 'r']], note: 'Blue: the rook on the file. Red: the rook that will be attacked.' },
            },
            {
              move: 'Rh1+', reply: 'Ke2',
              text: ['The rook on h8 protects the rook on h1.', 'Check, and the king has to move.'],
              visuals: { arrows: [['h4', 'h1', 'g']], squares: [['f1', 'r']] },
            },
            {
              move: 'Rxb1',
              text: ['The rook on h1 attacks along the first rank.', 'Take the rook on b1.'],
              visuals: { arrows: [['h1', 'b1', 'g']] },
            },
          ],
          done: ['The quiet move Rbh8 was worth a whole rook.', 'On an open file, the back rank is where the threats land.'],
        },
        {
          id: 'find-the-h-file-move', role: 'test', title: 'Use the open file',
          ask: ['Black to move.', 'The h-file has no pawns on it.', 'Bring the second rook there.'],
          fen: '6r1/5p2/6k1/3R4/2pP3r/P7/1P3PP1/2R3K1 b - - 2 35',
          steps: [{
            move: 'Rgh8', features: [['openFiles', null, 'h']], hint: 'Your rook on h4 is already on the file.',
            text: ['The second rook comes to the h-file, behind the first.', 'Now Rh1+ threatens the rook on c1.'],
            visuals: { arrows: [['g8', 'h8', 'g']], squares: [['h4', 'b'], ['c1', 'r']] },
          }],
          done: ['Before you plan anything, look for an open file and a rook that can use it.'],
        },
        {
          id: 'find-the-a-file-move', role: 'test', title: 'Use the open file again',
          ask: ['White to move.', 'The a-file has no pawns on it.', 'Bring the second rook there.'],
          fen: '1k4r1/Rpp2p1p/5p2/8/1rPp4/8/1P3PPP/5RK1 w - - 1 23',
          steps: [{
            move: 'Rfa1', features: [['openFiles', null, 'a']], hint: 'Your rook on a7 is already on the file.',
            text: ['The second rook protects the first.', 'Now Ra8+ is a threat, and the rook on g8 cannot hold on.'],
            visuals: { arrows: [['f1', 'a1', 'g']], squares: [['a7', 'b']] },
          }],
          done: ['Double rooks on the file, behind your first rook.'],
        },
      ],
      takeaway: [
        'Put a rook on an open file.',
        'Double the second rook behind it.',
        'Look at what the file leads to: the back ranks.',
      ],
    },
    {
      id: 'rook-to-seventh',
      intro: [
        'A rook on the seventh rank, which is the second rank from the enemy side, attacks the pawns that have not moved.',
        'It also cuts the enemy king off from the rest of the board.',
        'Two rooks on the seventh are very hard to stop.',
      ],
      scenes: [
        {
          id: 'rook-takes-on-the-seventh', role: 'lesson', title: 'The rook that lands on the seventh',
          fen: 'r4rk1/pQp1q1p1/Pp1p1p1p/1P1Pp3/4P3/5N2/1P3PPP/2R4K w - - 1 24',
          steps: [
            {
              move: 'Rxc7', reply: 'Qxc7',
              text: [
                'This is from a real game.',
                'The pawn on c7 is attacked twice, by your rook on c1 and by your queen on b7.',
                'It is defended once, by the black queen.',
                'Take it with the rook.',
              ],
              visuals: { arrows: [['c1', 'c7', 'g']], squares: [['c7', 'r'], ['b7', 'b']], note: 'Red: the pawn. Blue: your queen, which supports the capture.' },
            },
            {
              move: 'Qxc7',
              text: ['Black took the rook with the queen.', 'Your queen takes it back, and you have won the queen for a rook.'],
              visuals: { arrows: [['b7', 'c7', 'g']] },
            },
          ],
          done: ['The pawns on the seventh rank are the weakest, because few pieces defend them.', 'Win them with a rook and a queen together.'],
        },
        {
          id: 'find-the-seventh-rank-move', role: 'test', title: 'Find the move to the seventh',
          ask: ['White to move.', 'Put a rook on the seventh rank.', 'Find the move.'],
          fen: 'rq1r2k1/5p1p/p2p2p1/1p1Q4/8/7P/PP3PP1/2R1R1K1 w - - 1 24',
          steps: [{
            move: 'Re7', hint: 'Your rook on e1 can go up the open e-file.',
            text: ['The rook on e7 attacks the pawn on f7.', 'Your second rook can follow to c7 and double on the seventh.'],
            visuals: { arrows: [['e1', 'e7', 'g']], squares: [['f7', 'r']] },
          }],
          done: ['Before you plan anything, look for a rook that can reach the seventh rank.'],
        },
      ],
      takeaway: [
        'A rook on the seventh attacks the pawns that have not moved.',
        'Two rooks on the seventh are very strong.',
        'Count attackers and defenders on the pawn you want to take.',
      ],
    },
  ],
};
