// Hanging pieces, in the same shape as forks.mjs: a tempting capture that fails, the capture that works, a second example,
// then a position to solve alone. Everything here is checked by scripts/build-teach.mjs against Stockfish.
export default {
  course: 'hanging-pieces',
  lessons: [
    {
      id: 'free-pieces',
      intro: [
        'A piece is hanging when nothing defends it.',
        'If you take it and nothing can take your piece back, you have won it for free.',
        'Before every capture, ask one question: what defends it?',
      ],
      scenes: [
        {
          id: 'the-defended-knight', role: 'experiment', title: 'A knight that looks free',
          fen: '3r2k1/5ppp/8/3n4/8/8/3Q1PPP/6K1 w - - 0 1',
          steps: [{
            move: 'Qxd5', flawed: true, reply: 'Rxd5',
            text: [
              'Your queen on d2 attacks the knight on d5.',
              'Winning a knight sounds good, so take it.',
            ],
            after: [
              'The rook on d8 was defending the knight.',
              'It took your queen.',
              'You won a knight and lost a queen.',
            ],
            visuals: { arrows: [['d2', 'd5', 'g']], squares: [['d8', 'r']], note: 'Red: the rook that defends the knight.' },
          }],
        },
        {
          id: 'take-the-bishop', role: 'lesson', title: 'Take the one nothing defends',
          fen: '6k1/5pp1/2p4p/1n3b2/8/3Q4/5PPP/6K1 w - - 0 1',
          steps: [{
            move: 'Qxf5', claim: 'hangingPiece', minCp: 250,
            text: [
              'Your queen attacks two pieces: the knight on b5 and the bishop on f5.',
              'The pawn on c6 defends the knight.',
              'Nothing defends the bishop.',
              'Take the bishop.',
            ],
            visuals: { arrows: [['d3', 'f5', 'g']], squares: [['b5', 'y'], ['c6', 'y'], ['f5', 'r']], note: 'Yellow: the knight and the pawn that defends it. Red: the bishop nothing defends.' },
            refute: {
              Qxb5: {
                text: ['The pawn on c6 defends the knight.', 'It takes your queen.', 'You won a knight and lost a queen.'],
                reply: 'cxb5',
              },
            },
          }],
          done: ['You won a bishop for nothing.', 'The knight was defended, so it was safe. The bishop was not.'],
        },
        {
          id: 'knight-takes-the-rook', role: 'lesson', title: 'Look at every piece',
          fen: '6k1/pp3p1p/6p1/3r4/8/2N5/PP3PPP/6K1 w - - 0 1',
          steps: [{
            move: 'Nxd5', claim: 'hangingPiece', minCp: 350,
            text: [
              'Your knight on c3 attacks the rook on d5.',
              'Check the squares around the rook: no black pawn or piece can take on d5.',
              'The rook is hanging.',
              'Take it.',
            ],
            visuals: { arrows: [['c3', 'd5', 'g']], squares: [['d5', 'r']], note: 'Red: the rook with no defender.' },
          }],
          done: ['A whole rook, for nothing.', 'Hanging pieces are often just sitting in the open, waiting for someone to look.'],
        },
        {
          id: 'find-the-free-piece', role: 'test', title: 'Find the free piece',
          ask: ['White to move.', 'One black piece has no defender.', 'Take it, and leave the defended one alone.'],
          fen: '6k1/1b3pp1/4p2p/3n4/8/1Q6/5PPP/6K1 w - - 0 1',
          steps: [{
            move: 'Qxb7', claim: 'hangingPiece', minCp: 250, hint: 'Check what defends each piece your queen attacks.',
            text: ['The queen attacks the knight on d5 and the bishop on b7.', 'The bishop on b7 has no defender.', 'The knight on d5 is defended by the pawn on e6 and by the bishop.'],
            visuals: { arrows: [['b3', 'b7', 'g']], squares: [['b7', 'r'], ['d5', 'y']], note: 'Red: the free bishop. Yellow: the defended knight.' },
            refute: {
              Qxd5: { text: ['The knight is defended twice.', 'The pawn takes your queen.', 'Check what defends a piece before you take it.'], reply: 'exd5' },
            },
          }],
          done: ['Ask what defends it, every time.'],
        },
      ],
      takeaway: [
        'Before you capture, ask what defends the piece.',
        'If nothing does, take it for free.',
        'If something does, count what you win and what you lose.',
      ],
    },
    {
      id: 'trade-up',
      intro: [
        'Pieces are worth different amounts: a pawn is 1, a knight or bishop 3, a rook 5 and a queen 9.',
        'A defended piece can still be won, if you take it with something worth less.',
        'Count what you give and what you get.',
      ],
      scenes: [
        {
          id: 'rook-for-a-knight', role: 'experiment', title: 'Giving more than you get',
          fen: '6k1/5pp1/4p2p/3n4/8/8/3R1PPP/6K1 w - - 0 1',
          steps: [{
            move: 'Rxd5', flawed: true, reply: 'exd5',
            text: [
              'Your rook on d2 attacks the knight on d5.',
              'The pawn on e6 defends it, but a knight is a piece, so take it anyway.',
            ],
            after: [
              'The pawn took your rook.',
              'A rook is worth 5 and a knight only 3.',
              'You gave up more than you won.',
            ],
            visuals: { arrows: [['d2', 'd5', 'g']], squares: [['e6', 'r']], note: 'Red: the pawn that takes back.' },
          }],
        },
        {
          id: 'pawn-takes-the-knight', role: 'lesson', title: 'A pawn takes a knight',
          fen: '6k1/5pp1/4p2p/3n4/4P3/8/5PPP/1N4K1 w - - 0 1',
          steps: [{
            move: 'exd5', claim: 'tradeUp', minCp: 150, reply: 'exd5',
            text: [
              'The knight on d5 is defended by the pawn on e6.',
              'But your pawn on e4 can take it.',
              'A pawn is worth 1 and a knight 3.',
              'Take it.',
            ],
            visuals: { arrows: [['e4', 'd5', 'g']], squares: [['e6', 'y']], note: 'Yellow: the pawn that takes back.' },
          }],
          done: ['You gave a pawn and won a knight.', 'Even when they take back, you are two points ahead.'],
        },
        {
          id: 'rook-takes-the-queen', role: 'lesson', title: 'A rook takes a queen',
          fen: '6k1/5pp1/4p2p/3q4/8/8/3R1PPP/5RK1 w - - 0 1',
          steps: [{
            move: 'Rxd5', claim: 'tradeUp', minCp: 350, reply: 'exd5',
            text: [
              'The queen on d5 is defended by the pawn on e6.',
              'It also attacks your rook.',
              'A rook is worth 5 and a queen 9.',
              'Take it.',
            ],
            visuals: { arrows: [['d2', 'd5', 'g']], squares: [['e6', 'y']], note: 'Yellow: the pawn that takes back.' },
          }],
          done: ['You gave a rook and won a queen.', 'The bigger the piece you take, the more you gain.'],
        },
        {
          id: 'bishop-takes-the-rook', role: 'lesson', title: 'A bishop takes a rook',
          fen: '6k1/5pp1/2p4p/3r4/8/1B6/5PPP/R5K1 w - - 0 1',
          steps: [{
            move: 'Bxd5', claim: 'tradeUp', minCp: 150, reply: 'cxd5',
            text: [
              'The rook on d5 is defended by the pawn on c6.',
              'Your bishop on b3 attacks it.',
              'A bishop is worth 3 and a rook 5.',
              'Take it.',
            ],
            visuals: { arrows: [['b3', 'd5', 'g']], squares: [['c6', 'y']], note: 'Yellow: the pawn that takes back.' },
          }],
          done: ['A bishop for a rook: you are two points ahead.'],
        },
        {
          id: 'which-piece-takes', role: 'test', title: 'Which piece should take?',
          ask: ['White to move.', 'A black knight is defended by the rook.', 'Take it with the piece that is worth the least.'],
          fen: '3r2k1/5pp1/p6p/1p1n4/4P3/8/5PPP/RN4K1 w - - 0 1',
          steps: [{
            move: 'exd5', claim: 'tradeUp', minCp: 80, hint: 'Which of your pieces is worth the least?',
            text: ['The pawn takes the knight.', 'If the rook takes back, your pawn is worth less than the knight you won.'],
            visuals: { arrows: [['e4', 'd5', 'g']], squares: [['d8', 'y']], note: 'Yellow: the rook that defends the knight.' },
          }],
          done: ['Count what you give and what you get.'],
        },
      ],
      takeaway: [
        'A defended piece can still be won.',
        'Take it with a piece worth less than the one you take.',
        'Count what you give and what you get before you capture.',
      ],
    },
  ],
};
