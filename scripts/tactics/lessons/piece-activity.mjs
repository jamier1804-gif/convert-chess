// Piece activity: see pawn-structure.mjs. Features are confirmed by src/lib/strategy/detect.ts and the engine confirms the move.
export default {
  course: 'piece-activity',
  lessons: [
    {
      id: 'outposts',
      intro: [
        'An outpost is a square deep in enemy territory that no enemy pawn can ever attack.',
        'A knight on an outpost, supported by one of your own pawns, cannot be driven away.',
        'From there it attacks squares the opponent would like to use.',
      ],
      scenes: [
        {
          id: 'outpost-on-e5', role: 'lesson', title: 'A knight no pawn can chase',
          fen: '3r3k/3P2p1/p6p/1pp5/3P3P/P1P2N2/1P3K2/8 w - - 1 36',
          steps: [
            {
              move: 'Ne5', features: [['outposts', 'w', 'e5']], reply: 'Rxd7', replyMargin: 150,
              text: [
                'This is from a real game.',
                'The square e5 is an outpost: your pawn on d4 supports it, and no black pawn can ever attack it.',
                'A knight there cannot be driven away by a pawn.',
                'It also guards d7 and f7.',
              ],
              visuals: { arrows: [['f3', 'e5', 'g']], squares: [['e5', 'b'], ['d4', 'b']], note: 'Blue: the outpost and the pawn that supports it.' },
            },
            {
              move: 'Nxd7',
              text: ['Black took the pawn on d7, but the knight guards that square.', 'Take the rook.'],
              visuals: { arrows: [['e5', 'd7', 'g']] },
            },
          ],
          done: ['The knight on the outpost won a rook for a pawn.', 'A knight on an outpost attacks squares the opponent cannot easily cover.'],
        },
        {
          id: 'outpost-on-d4', role: 'lesson', title: 'The same idea for Black',
          fen: '8/6k1/6p1/2p1p1Kp/2P1N2P/1n4P1/5P2/8 b - - 5 54',
          steps: [
            {
              move: 'Nd4', features: [['outposts', 'b', 'd4']], reply: 'f3',
              text: [
                'This is from a real game.',
                'The square d4 is an outpost for Black: your pawns on c5 and e5 support it, and no white pawn can attack it.',
                'Put the knight there.',
              ],
              visuals: { arrows: [['b3', 'd4', 'g']], squares: [['d4', 'b'], ['c5', 'b'], ['e5', 'b']], note: 'Blue: the outpost and the pawns that support it.' },
            },
            {
              move: 'Nxf3#',
              text: ['White moved the pawn, and now the knight takes it with checkmate.'],
              visuals: { arrows: [['d4', 'f3', 'g']], squares: [['g5', 'r']] },
            },
          ],
          done: ['Checkmate, from a knight that nothing could chase away.', 'An outpost is not only a good square: it is a base to attack from.'],
        },
        {
          id: 'find-the-outpost', role: 'test', title: 'Find the outpost',
          ask: ['White to move.', 'Your pawn on g4 supports a square where no black pawn can attack a knight.', 'Put the knight on it.'],
          fen: '6k1/5p1p/p3rp1Q/1p6/3P2PN/2Pq1PKP/8/8 w - - 1 33',
          steps: [{
            move: 'Nf5', features: [['outposts', 'w', 'f5']], hint: 'The square is on the f-file, in front of your pawn on g4.',
            text: ['The knight on f5 is supported by the pawn on g4, and no black pawn can attack it.', 'Here it also covers g7, so your queen on h6 threatens checkmate there.'],
            visuals: { arrows: [['h4', 'f5', 'g']], squares: [['f5', 'b'], ['g4', 'b']] },
          }],
          done: ['Look for a square in front of your pawn that no enemy pawn can reach.'],
        },
      ],
      takeaway: [
        'An outpost is supported by your pawn and out of reach of enemy pawns.',
        'Put a knight there, and it cannot be chased away.',
        'Before you trade pawns, check whether it gives the enemy a pawn that could attack your outpost.',
      ],
    },
    {
      id: 'open-files',
      intro: [
        'An open file is a file with no pawns of either colour on it.',
        'A rook on an open file attacks everything along it, and can reach the enemy\'s back ranks.',
        'Two rooks on the same open file support each other.',
      ],
      scenes: [
        {
          id: 'doubling-on-the-a-file', role: 'lesson', title: 'Double rooks on the file',
          fen: '1k5r/Rpp2ppp/8/8/8/4P1PK/4r2P/7R w - - 1 24',
          steps: [
            {
              move: 'Rha1', features: [['openFiles', null, 'a']], reply: 'c5',
              text: [
                'This is from a real game.',
                'The a-file is open: neither side has a pawn on it.',
                'Your rook on a7 is already there.',
                'Bring the second rook to the file, behind the first.',
              ],
              visuals: { arrows: [['h1', 'a1', 'g']], squares: [['a7', 'b']], note: 'Blue: the rook already on the file.' },
            },
            {
              move: 'Ra8+', reply: 'Kc7',
              text: ['The rook on a1 protects the rook on a8.', 'Check, and the king has to move.'],
              visuals: { arrows: [['a7', 'a8', 'g']], squares: [['b8', 'r']] },
            },
            {
              move: 'Rxh8',
              text: ['The king stepped away, so the rook on h8 is unprotected.', 'Take it.'],
              visuals: { arrows: [['a8', 'h8', 'g']] },
            },
          ],
          done: ['Two rooks on an open file won a rook.', 'The second rook protects the first, so the first can go in with check.'],
        },
        {
          id: 'doubling-on-the-d-file', role: 'lesson', title: 'Pressure on the file',
          fen: '3k3r/p2nbppp/1p6/3R4/8/8/PP4PP/2K4R w - - 1 19',
          steps: [
            {
              move: 'Rhd1', features: [['openFiles', null, 'd']], reply: 'Kc8',
              text: [
                'This is from a real game.',
                'The d-file is open, and your rook on d5 is already on it.',
                'Bring the other rook to d1.',
                'Both rooks now attack the knight on d7, and the king is its only defender.',
              ],
              visuals: { arrows: [['h1', 'd1', 'g']], squares: [['d7', 'r'], ['d5', 'b']], note: 'Red: the knight. Blue: the first rook.' },
            },
            {
              move: 'Rxd7',
              text: ['Two attackers against one defender.', 'Take the knight.'],
              visuals: { arrows: [['d5', 'd7', 'g']] },
            },
          ],
          done: ['Doubled rooks beat a single defender.', 'Count attackers and defenders on the file, as you would anywhere else.'],
        },
        {
          id: 'find-the-open-file', role: 'test', title: 'Use the open file',
          ask: ['Black to move.', 'The a-file has no pawns on it.', 'Put a rook on it.'],
          fen: '5r2/1pp2kp1/1p1p1p2/3P4/3P1B2/4N3/rPP2PP1/1K5R b - - 1 24',
          steps: [{
            move: 'Rfa8', features: [['openFiles', null, 'a']], hint: 'You already have a rook on a2. Bring the other one.',
            text: ['The second rook comes to the a-file, behind the first.', 'Now Ra1+ is a threat.'],
            visuals: { arrows: [['f8', 'a8', 'g']], squares: [['a2', 'b']] },
          }],
          done: ['Before you plan anything, look for an open file and a rook that can use it.'],
        },
      ],
      takeaway: [
        'Put a rook on an open file.',
        'Double rooks, so each protects the other.',
        'Count attackers and defenders on the file before you capture.',
      ],
    },
    {
      id: 'bad-bishops',
      intro: [
        'A bad bishop is hemmed in by its own pawns, which stand on the colour it moves on.',
        'It has few squares to go to, and the pawns it bumps into cannot move out of its way.',
        'The simplest cure is to trade it for a piece that is doing more.',
      ],
      scenes: [
        {
          id: 'trade-the-bad-bishop', role: 'lesson', title: 'Trade it off',
          fen: 'r4r1k/1bq1b1pp/p4p2/1p1npP2/3p2N1/PB1P1Q1P/NPP3P1/R4RK1 w - - 2 19',
          steps: [
            {
              move: 'Bxd5', features: [['badBishops', 'w', 'b3']], reply: 'Bxd5', replyMargin: 200,
              text: [
                'This is from a real game.',
                'White\'s bishop on b3 is a bad bishop: five of White\'s seven pawns stand on its colour, and it can reach only three squares.',
                'Trade it for the knight on d5.',
              ],
              visuals: { arrows: [['b3', 'd5', 'g']], squares: [['b3', 'y'], ['d5', 'r']], note: 'Yellow: the bad bishop. Red: the knight it can take.' },
            },
            {
              move: 'Qxd5',
              text: ['Black took back with the bishop.', 'Your queen takes back, and lands on a central square.'],
              visuals: { arrows: [['f3', 'd5', 'g']] },
            },
          ],
          done: ['The bad bishop is gone, and the queen is active.', 'When a bishop is bad, trade it, or move your pawns off its colour.'],
        },
        {
          id: 'find-the-bishop-trade', role: 'test', title: 'Wake up the bishop',
          ask: ['Black to move.', 'Your bishop on b6 is hemmed in by your own pawns.', 'Find the capture that brings it to life.'],
          fen: 'r4k2/pp4p1/1bb2p1p/2Pp4/2B5/2P2P1R/P1P3PP/R5K1 b - - 0 20',
          steps: [{
            move: 'Bxc5+', features: [['badBishops', 'b', 'b6']], reply: 'Kf1', hint: 'The bishop can take the pawn on c5 with check.',
            text: ['The bishop takes the pawn with check, and comes out onto the open diagonal.', 'It wins a pawn, and the bishop is active.'],
            visuals: { arrows: [['b6', 'c5', 'g']], squares: [['b6', 'y'], ['g1', 'r']] },
          }],
          done: ['A bad bishop can come to life when a pawn on its diagonal disappears.'],
        },
      ],
      takeaway: [
        'A bad bishop has your own pawns on its colour.',
        'Trade it, or find a way to let it out.',
        'Keep your pawns on the opposite colour from your bishop.',
      ],
    },
  ],
};
