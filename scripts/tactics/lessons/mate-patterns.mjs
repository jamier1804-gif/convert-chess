// Named checkmate patterns: see forks.mjs for the format and what is checked.
export default {
  course: 'mate-patterns',
  lessons: [
    {
      id: 'smothered-mate',
      intro: [
        'A smothered mate is a checkmate by a knight, against a king that is surrounded by its own pieces.',
        'A knight is the only piece that checks without being blocked, so it can mate a king with no free squares.',
        'The king is usually in the corner, hemmed in by its own rook, bishop and pawns.',
      ],
      scenes: [
        {
          id: 'smothered-white-king', role: 'lesson', title: 'A king in the corner',
          fen: 'r4r2/1p1b3k/2pp3p/p4P2/2P1P1Q1/1P1n4/P5BP/R5RK b - - 0 29',
          steps: [{
            move: 'Nf2#', claim: 'checkmate', minCp: 5000,
            text: [
              'This is from a real game.',
              'The white king on h1 is surrounded by its own rook on g1, bishop on g2 and pawn on h2.',
              'It cannot move, because its own pieces fill every square around it.',
              'A knight on f2 gives check, and nothing can block a knight check.',
            ],
            visuals: { arrows: [['d3', 'f2', 'g']], squares: [['h1', 'r'], ['g1', 'b'], ['g2', 'b'], ['h2', 'b']], note: 'Blue: the king\'s own pieces.' },
          }],
          done: ['Checkmate.', 'The king\'s own pieces took away every square.'],
        },
        {
          id: 'smothered-black-king', role: 'lesson', title: 'The same pattern, from the other side',
          fen: 'r2qr1nk/pppb2bp/2np2p1/4ppN1/3P1B2/2P1P2P/PP1NBPP1/2RQR1K1 w - - 0 13',
          steps: [{
            move: 'Nf7#', claim: 'checkmate', minCp: 5000,
            text: [
              'This is from a real game.',
              'The black king on h8 is surrounded by its own knight on g8, bishop on g7 and pawn on h7.',
              'Your knight on g5 can jump to f7, which attacks h8.',
            ],
            visuals: { arrows: [['g5', 'f7', 'g']], squares: [['h8', 'r'], ['g8', 'b'], ['g7', 'b'], ['h7', 'b']], note: 'Blue: the king\'s own pieces.' },
          }],
          done: ['Checkmate.', 'Look for a king in the corner with no free squares, and a knight that can reach a square next to it.'],
        },
        {
          id: 'find-the-smothered-mate', role: 'test', title: 'Find the smothered mate',
          ask: ['Black to move.', 'The white king is boxed in by its own pieces.', 'Find the checkmate.'],
          fen: '2r2rk1/5ppp/p7/1p1pPp1Q/5P2/2P4n/PPB3PP/R5RK b - - 0 27',
          steps: [{
            move: 'Nf2#', claim: 'checkmate', minCp: 5000, hint: 'Your knight on h3 can reach a square that checks the king.',
            text: ['The knight on f2 checks the king on h1.', 'The king has no squares, because of its rook on g1 and its pawns on g2 and h2.'],
            visuals: { arrows: [['h3', 'f2', 'g']], squares: [['h1', 'r']] },
          }],
          done: ['Before every move, look at where the enemy king has room to go.'],
        },
      ],
      takeaway: [
        'Look for a king in the corner surrounded by its own pieces.',
        'A knight can check it, because nothing can block a knight check.',
        'If the king has no free square, the check is mate.',
      ],
    },
    {
      id: 'arabian-mate',
      intro: [
        'The Arabian mate uses a rook and a knight against a king in the corner.',
        'The rook gives check next to the king.',
        'The knight stands two squares away on a diagonal, so it protects the rook and takes away another square.',
      ],
      scenes: [
        {
          id: 'arabian-seventh', role: 'lesson', title: 'The rook on the seventh',
          fen: '1r3r1k/4R3/5Npp/1pp1P3/2n1R2P/q5P1/5PK1/8 w - - 0 40',
          steps: [{
            move: 'Rh7#', claim: 'checkmate', minCp: 5000,
            text: [
              'This is from a real game.',
              'The black king is in the corner, on h8.',
              'Your knight on f6 attacks the squares g8 and h7.',
              'A rook on h7 gives check, and the knight protects it, so the king cannot take it.',
            ],
            visuals: { arrows: [['e7', 'h7', 'g']], squares: [['h8', 'r'], ['f6', 'b'], ['g8', 'y']], note: 'Blue: the knight. Yellow: a square it covers.' },
          }],
          done: ['Checkmate.', 'The rook takes the g7 square away, and the knight takes g8 away.'],
        },
        {
          id: 'arabian-eighth', role: 'lesson', title: 'The rook on the eighth',
          fen: 'r3rb1k/5p1p/2p2N2/pp1p3p/3P2R1/3B1P1P/PPP2P1q/1K1R4 w - - 0 24',
          steps: [{
            move: 'Rg8#', claim: 'checkmate', minCp: 5000,
            text: [
              'This is from a real game.',
              'The black king is on h8, and its own pawn is on h7.',
              'Your knight on f6 protects the square g8.',
              'A rook on g8 gives check, and the king cannot take it.',
              'The black rook on e8 cannot take it either, because its own bishop on f8 is in the way.',
            ],
            visuals: { arrows: [['g4', 'g8', 'g']], squares: [['h8', 'r'], ['f6', 'b'], ['f8', 'y']], note: 'Blue: the knight. Yellow: the bishop that blocks the rook.' },
          }],
          done: ['Checkmate.', 'The knight on f6 is the key piece: it guards the rook and shuts the king in.'],
        },
        {
          id: 'find-the-arabian-mate', role: 'test', title: 'Find the Arabian mate',
          ask: ['Black to move.', 'Your knight on f3 and your rook can mate the king in the corner.', 'Find the checkmate.'],
          fen: '5r1k/p5p1/7r/2Q1p3/8/P4nP1/B4P1P/1R3R1K b - - 0 35',
          steps: [{
            move: 'Rxh2#', claim: 'checkmate', minCp: 5000, hint: 'Your rook on h6 goes down the h-file.',
            text: ['The rook takes the pawn on h2 and gives check.', 'The knight on f3 protects it and covers g1, so the king has no square.'],
            visuals: { arrows: [['h6', 'h2', 'g']], squares: [['h1', 'r'], ['f3', 'b']] },
          }],
          done: ['Before every move, look for a king in the corner and a knight two squares away on the diagonal.'],
        },
      ],
      takeaway: [
        'Look for a king in the corner.',
        'Put a knight two squares away on the diagonal.',
        'Then check with the rook next to the king, protected by the knight.',
      ],
    },
    {
      id: 'anastasia-mate',
      intro: [
        'Anastasia\'s mate uses a rook and a knight against a king on the edge of the board.',
        'The king\'s own pawn blocks one of its squares.',
        'The knight covers the two squares beside it, and the rook checks along the edge.',
      ],
      scenes: [
        {
          id: 'anastasia-first', role: 'lesson', title: 'The knight on e7',
          fen: '4rr2/ppp1Nppk/2p1b3/2q3B1/2n1R3/8/PPP2PPP/3R2K1 w - - 0 17',
          steps: [{
            move: 'Rh4#', claim: 'checkmate', minCp: 5000,
            text: [
              'This is from a real game.',
              'The black king is on h7, and its own pawn on g7 blocks one square.',
              'Your knight on e7 covers g8 and g6.',
              'A rook on h4 checks along the h-file, and the king cannot go to h6 or h8.',
            ],
            visuals: { arrows: [['e4', 'h4', 'g']], squares: [['h7', 'r'], ['e7', 'b'], ['g7', 'y']], note: 'Blue: the knight. Yellow: the king\'s own pawn.' },
          }],
          done: ['Checkmate.', 'The pawn, the knight and the rook between them cover every square.'],
        },
        {
          id: 'anastasia-second', role: 'lesson', title: 'The same pattern again',
          fen: 'r3r3/pp1qNppk/8/2p2P2/8/4R3/PPP3PP/4R1K1 w - - 0 29',
          steps: [{
            move: 'Rh3#', claim: 'checkmate', minCp: 5000,
            text: [
              'This is from a real game.',
              'The black king is on h7 again, with its own pawn on g7.',
              'Your knight on e7 covers g8 and g6.',
              'Bring the rook from e3 to h3.',
            ],
            visuals: { arrows: [['e3', 'h3', 'g']], squares: [['h7', 'r'], ['e7', 'b']], note: 'Blue: the knight.' },
          }],
          done: ['Checkmate.', 'Look for a knight on e7 and a king on h7, and then bring a rook to the h-file.'],
        },
        {
          id: 'find-the-anastasia-mate', role: 'test', title: 'Find the Anastasia mate',
          ask: ['White to move.', 'Your knight is already on the right square.', 'Find the checkmate.'],
          fen: 'r4r2/2R1N1pk/p7/3pp3/q2Pn3/P3R3/2P2PPP/6K1 w - - 0 22',
          steps: [{
            move: 'Rh3#', claim: 'checkmate', minCp: 5000, hint: 'Bring the rook on e3 to the h-file.',
            text: ['The rook checks along the h-file.', 'The knight on e7 covers g8 and g6, and the pawn on g7 blocks the king.'],
            visuals: { arrows: [['e3', 'h3', 'g']], squares: [['h7', 'r'], ['e7', 'b']] },
          }],
          done: ['Before every move, look at where the enemy king stands and which squares your knight covers.'],
        },
      ],
      takeaway: [
        'Look for a king on the edge with its own pawn beside it.',
        'Put a knight where it covers the two squares next to the pawn.',
        'Then check along the edge file with a rook.',
      ],
    },
    {
      id: 'boden-mate',
      intro: [
        'Boden\'s mate uses two bishops on crossing diagonals.',
        'One bishop gives check, and the other covers the squares the king would run to.',
        'The king is hemmed in by its own pieces, usually after castling long.',
      ],
      scenes: [
        {
          id: 'boden-classic', role: 'lesson', title: 'The classic pattern',
          fen: '2kr3r/p2nqpp1/2p1pn1p/8/3P1B1P/2PB4/PP3PP1/2KR3R w - - 0 19',
          steps: [{
            move: 'Ba6#', claim: 'checkmate', minCp: 5000,
            text: [
              'This is from a real game.',
              'The black king on c8 is boxed in by its own rook on d8 and knight on d7.',
              'Your bishop on f4 already covers b8 and c7.',
              'A bishop on a6 gives check and covers b7.',
            ],
            visuals: { arrows: [['d3', 'a6', 'g']], squares: [['c8', 'r'], ['f4', 'b'], ['b8', 'y'], ['c7', 'y']], note: 'Blue: the first bishop. Yellow: the squares it covers.' },
          }],
          done: ['Checkmate.', 'The two bishops cross at the king, and nothing is left for it.'],
        },
        {
          id: 'boden-centre', role: 'lesson', title: 'A king in the centre',
          fen: '2kr3r/ppp2ppp/3b1n2/8/1PbP4/P1N1P2P/2PN2P1/R2QK2R b KQ - 0 13',
          steps: [{
            move: 'Bg3#', claim: 'checkmate', minCp: 5000,
            text: [
              'This is from a real game.',
              'The white king on e1 is boxed in by its own queen on d1 and knight on d2.',
              'Your bishop on c4 already covers e2 and f1.',
              'A bishop on g3 gives check and covers f2.',
            ],
            visuals: { arrows: [['d6', 'g3', 'g']], squares: [['e1', 'r'], ['c4', 'b'], ['e2', 'y'], ['f1', 'y']], note: 'Blue: the first bishop. Yellow: the squares it covers.' },
          }],
          done: ['Checkmate.', 'The same two-bishop pattern works wherever the king is boxed in by its own pieces.'],
        },
        {
          id: 'find-the-boden-mate', role: 'test', title: 'Find the Boden mate',
          ask: ['Black to move.', 'One of your bishops already covers two squares near the king.', 'Find the checkmate with the other.'],
          fen: 'r4rk1/pp3p1p/2nb2p1/3p4/2pP4/P1PbPN1P/1P1N2P1/R2QK1R1 b Q - 0 18',
          steps: [{
            move: 'Bg3#', claim: 'checkmate', minCp: 5000, hint: 'Your bishop on d6 can reach the diagonal that checks the king on e1.',
            text: ['The bishop on g3 gives check and covers f2.', 'The bishop on d3 covers e2 and f1, so the king is stuck behind its queen and knight.'],
            visuals: { arrows: [['d6', 'g3', 'g']], squares: [['e1', 'r'], ['d3', 'b']] },
          }],
          done: ['Before every move, look for a king whose own pieces block its escape, and a bishop that checks it.'],
        },
      ],
      takeaway: [
        'Look for a king boxed in by its own pieces.',
        'Get one bishop to cover the escape squares.',
        'Then check with the other bishop on the crossing diagonal.',
      ],
    },
    {
      id: 'hook-mate',
      intro: [
        'A hook mate uses a rook, a knight and a pawn.',
        'The rook gives check, the knight protects the rook, and a pawn protects the knight.',
        'The king\'s own pawns block its other squares.',
      ],
      scenes: [
        {
          id: 'hook-rook-knight-pawn', role: 'lesson', title: 'Rook, knight and pawn',
          fen: '8/5R2/p2kp1p1/3pN1p1/3P2P1/Prr4P/6K1/8 w - - 7 41',
          steps: [{
            move: 'Rd7#', claim: 'checkmate', minCp: 5000,
            text: [
              'This is from a real game.',
              'The black king is on d6, with its own pawns on d5 and e6.',
              'Your knight on e5 protects the square d7, and your pawn on d4 protects the knight.',
              'Your pawn on d4 also covers c5, and the knight covers c6.',
              'A rook on d7 gives check, and the king cannot take it.',
            ],
            visuals: { arrows: [['f7', 'd7', 'g']], squares: [['d6', 'r'], ['e5', 'b'], ['d4', 'b']], note: 'Blue: the knight, and the pawn that protects it.' },
          }],
          done: ['Checkmate.', 'Each piece protects the next, and the king\'s own pawns do the rest.'],
        },
        {
          id: 'hook-second', role: 'lesson', title: 'The same chain',
          fen: '8/1p2R3/2kp4/p1pNp3/2K1P1b1/P2P4/1PP2r2/8 w - - 10 40',
          steps: [{
            move: 'Rc7#', claim: 'checkmate', minCp: 5000,
            text: [
              'This is from a real game.',
              'The black king is on c6, with its own pawns on b7, c5 and d6.',
              'Your knight on d5 protects c7, and your pawn on e4 and your king protect the knight.',
              'The knight also covers b6.',
              'A rook on c7 gives check, and the king cannot take it.',
            ],
            visuals: { arrows: [['e7', 'c7', 'g']], squares: [['c6', 'r'], ['d5', 'b'], ['e4', 'b']], note: 'Blue: the knight, and the pawn that protects it.' },
          }],
          done: ['Checkmate.', 'Count the chain: rook, knight, pawn.'],
        },
        {
          id: 'find-the-hook-mate', role: 'test', title: 'Find the hook mate',
          ask: ['Black to move.', 'A rook check is protected by a knight, which is protected by a pawn.', 'Find the checkmate.'],
          fen: '8/1pQ2p2/3Pp1r1/8/2PpkP2/4n1Pp/2P1RK1P/2r5 b - - 1 51',
          steps: [{
            move: 'Rf1#', claim: 'checkmate', minCp: 5000, hint: 'Your rook on c1 can reach the first rank next to the king.',
            text: ['The rook on f1 gives check, and the knight on e3 protects it.', 'The pawn on d4 and your king protect the knight, so the white king cannot take either.'],
            visuals: { arrows: [['c1', 'f1', 'g']], squares: [['f2', 'r'], ['e3', 'b'], ['d4', 'b']] },
          }],
          done: ['Before every move, look for a rook check that something protects.'],
        },
      ],
      takeaway: [
        'The rook checks, the knight protects the rook, and a pawn protects the knight.',
        'The king\'s own pawns and pieces block its escape.',
        'Check that every link in the chain is protected.',
      ],
    },
  ],
};
