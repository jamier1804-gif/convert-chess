// Opening tactics: see forks.mjs for the format and what is checked.
export default {
  course: 'opening-tactics',
  lessons: [
    {
      id: 'attack-f7',
      intro: [
        'At the start of the game, f7 is defended only by the king, and f2 only by the white king.',
        'Those pawns are the weakest points in the opening.',
        'If you can attack f7 or f2 with two pieces, a capture there can be checkmate.',
      ],
      scenes: [
        {
          id: 'queen-and-knight', role: 'lesson', title: 'Queen and knight on f7',
          fen: 'rnbqkb1r/1p3ppp/p3p3/2p1N3/2B1n3/5Q2/PPPP1PPP/R1B1K2R w KQkq - 0 9',
          steps: [{
            move: 'Qxf7#', claim: 'checkmate', minCp: 5000,
            text: [
              'This is from a real game.',
              'The black pawn on f7 is defended only by the king.',
              'Your queen on f3 and your knight on e5 both attack it.',
              'The queen takes f7, and the knight protects her, so the king cannot take back.',
            ],
            visuals: { arrows: [['f3', 'f7', 'g']], squares: [['f7', 'r'], ['e5', 'b']], note: 'Red: the weak pawn. Blue: the knight that protects the queen.' },
          }],
          done: ['Checkmate.', 'The black pieces on d8 and f8 blocked the king\'s own escape squares.'],
        },
        {
          id: 'bishop-and-queen', role: 'lesson', title: 'Bishop and queen on f7',
          fen: '1r1qkbnr/pppbpppp/2n5/8/2BP4/1Q2P3/PP3PPP/RNB1K1NR w KQk - 3 7',
          steps: [{
            move: 'Bxf7#', claim: 'checkmate', minCp: 5000,
            text: [
              'This is from a real game.',
              'Your bishop on c4 and your queen on b3 both aim at f7 along the same diagonal.',
              'The bishop takes the pawn, and the queen protects it.',
              'The black king is boxed in by its own queen, bishops and pawn.',
            ],
            visuals: { arrows: [['c4', 'f7', 'g']], squares: [['e8', 'r'], ['b3', 'b']], note: 'Blue: the queen that protects the bishop.' },
          }],
          done: ['Checkmate.', 'A bishop and a queen on one diagonal is the classic attack on f7.'],
        },
        {
          id: 'find-the-f2-mate', role: 'test', title: 'Find the mate on f2',
          ask: ['Black to move.', 'The pawn on f2 is defended only by the king.', 'Find the checkmate.'],
          fen: 'r1b1kb1r/pp2pp1p/1qnp2p1/6B1/2B1P1n1/1NN5/PPP2PPP/R2QK2R b KQkq - 5 9',
          steps: [{
            move: 'Qxf2#', claim: 'checkmate', minCp: 5000, hint: 'Your queen and your knight on g4 both attack f2.',
            text: ['The queen takes f2, and the knight on g4 protects her.', 'The white queen on d1 blocks the king\'s own way out.'],
            visuals: { arrows: [['b6', 'f2', 'g']], squares: [['f2', 'r'], ['g4', 'b']] },
          }],
          done: ['Before every move in the opening, count the attackers on f7 and f2.'],
        },
      ],
      takeaway: [
        'Count the attackers on f7 and f2.',
        'Two attackers against a pawn defended only by the king can be checkmate.',
        'Protect your own f-pawn, and castle early.',
      ],
    },
    {
      id: 'quick-mates',
      intro: [
        'Many beginner games end in a few moves.',
        'The king is usually still in the middle, and its own pieces are in its way.',
        'Before every move, look at every check you have.',
      ],
      scenes: [
        {
          id: 'queen-on-h2', role: 'lesson', title: 'The queen on h2',
          fen: 'r1b2rk1/ppqnb1pp/2p1pP2/8/1P1P2n1/P1NB4/2P3PP/R1BQNRK1 b - - 0 13',
          steps: [{
            move: 'Qxh2#', claim: 'checkmate', minCp: 5000,
            text: [
              'This is from a real game.',
              'The white king is on g1, with its own rook on f1 and its own pawn on g2 beside it.',
              'Your knight on g4 attacks h2 and f2.',
              'The queen takes h2, the knight protects her, and the king has no square.',
            ],
            visuals: { arrows: [['c7', 'h2', 'g']], squares: [['g1', 'r'], ['g4', 'b']], note: 'Blue: the knight that protects the queen.' },
          }],
          done: ['Checkmate.', 'A queen and a knight next to a castled king are dangerous.'],
        },
        {
          id: 'smothered-in-the-opening', role: 'lesson', title: 'A king boxed in by its own pieces',
          fen: 'r1bqk2r/pppp1ppp/5n2/2b1p3/1nP5/1PN1P3/PB1PNPPP/R2QKB1R b KQkq - 2 6',
          steps: [{
            move: 'Nd3#', claim: 'checkmate', minCp: 5000,
            text: [
              'This is from a real game.',
              'The white king is still on e1, with its own queen, knight, bishop and pawn all around it.',
              'Your knight on b4 can jump to d3.',
              'It checks the king, and every other square next to it is full.',
            ],
            visuals: { arrows: [['b4', 'd3', 'g']], squares: [['e1', 'r'], ['d1', 'b'], ['d2', 'b'], ['e2', 'b'], ['f1', 'b']], note: 'Blue: the king\'s own pieces.' },
          }],
          done: ['Checkmate.', 'The king never castled, and its own pieces trapped it.'],
        },
        {
          id: 'find-the-quick-mate', role: 'test', title: 'Find the mate in two',
          ask: ['White to move.', 'A bishop check forces the king, and a knight move is mate.', 'Find the first move.'],
          fen: 'r1b1kb1r/pp1np1p1/2p4p/4p1N1/2B3n1/8/PPP2PPP/R1BNK2R w KQkq - 0 11',
          steps: [{
            move: 'Bf7+', reply: 'Kd8', hint: 'Check the king on e8 from c4.',
            text: ['The bishop takes f7 with check.', 'The king has to go to d8.'],
            visuals: { arrows: [['c4', 'f7', 'g']], squares: [['e8', 'r']] },
          }, {
            move: 'Ne6#', claim: 'checkmate', minCp: 5000,
            text: ['The knight checks from e6.', 'The bishop on f7 covers e8, and the king\'s own pieces fill the other squares.'],
            visuals: { arrows: [['g5', 'e6', 'g']], squares: [['d8', 'r'], ['f7', 'b']] },
          }],
          done: ['Before every move, look at every check you have.'],
        },
      ],
      takeaway: [
        'Look at every check before you do anything else.',
        'A king in the centre, boxed in by its own pieces, can be mated in a few moves.',
        'Castle early, so it cannot happen to you.',
      ],
    },
    {
      id: 'win-material-early',
      intro: [
        'The tactics from the first course happen in the opening too.',
        'Forks are the most common, because kings and rooks are still on their starting squares.',
        'Before you develop the next piece, check for a fork.',
      ],
      scenes: [
        {
          id: 'knight-fork-opening', role: 'lesson', title: 'Fork the king and the rook',
          fen: 'r2qkb1r/ppp2p1p/3p1np1/4p3/1n2P3/PP3Q1P/1P1PNPP1/RNB1K2R b KQkq - 0 9',
          steps: [
            {
              move: 'Nc2+', claim: 'fork', minCp: 300, reply: 'Kd1', replyMargin: 150,
              text: [
                'This is from a real game.',
                'The white king is still on e1, and the rook is on a1.',
                'Your knight on b4 can jump to c2, which attacks both.',
              ],
              visuals: { arrows: [['b4', 'c2', 'g']], squares: [['e1', 'r'], ['a1', 'r']], note: 'Red: the king and the rook.' },
            },
            {
              move: 'Nxa1',
              text: ['The king had to move, so the rook is yours.', 'Take it.'],
              visuals: { arrows: [['c2', 'a1', 'g']] },
            },
          ],
          done: ['A knight fork won a rook.', 'The white king stayed in the middle, so the fork came with check.'],
        },
        {
          id: 'queen-fork-opening', role: 'lesson', title: 'Fork the king and a bishop',
          fen: 'r1bqk2r/pppp1ppp/2n5/8/5B2/5P1P/PPP1P3/RN1QKB1R b KQkq - 0 10',
          steps: [
            {
              move: 'Qh4+', claim: 'fork', minCp: 200, reply: 'Kd2',
              text: [
                'This is from a real game.',
                'White has no pawn on f2, so the diagonal to the king is open.',
                'A queen check on h4 also attacks the bishop on f4.',
              ],
              visuals: { arrows: [['d8', 'h4', 'g']], squares: [['e1', 'r'], ['f4', 'r']], note: 'Red: the king and the bishop.' },
            },
            {
              move: 'Qxf4+',
              text: ['The king moved, so the bishop is loose.', 'Take it, with check.'],
              visuals: { arrows: [['h4', 'f4', 'g']] },
            },
          ],
          done: ['A pawn move that opens a diagonal to the king gives the queen a fork.', 'Always look at the diagonals around the white king.'],
        },
        {
          id: 'find-the-opening-fork', role: 'test', title: 'Find the fork',
          ask: ['Black to move.', 'A capture gives check and attacks a rook.', 'Find it.'],
          fen: 'r1b1k2r/pppp1ppp/2n2q2/3Q2B1/2P5/2P2N2/P3PPPP/R3KB1R b KQkq - 0 10',
          steps: [{
            move: 'Qxc3+', claim: 'fork', minCp: 250, reply: 'Qd2', hint: 'Look at the pawn on c3.',
            text: ['The queen takes the pawn on c3 with check.', 'From c3 she also attacks the rook on a1.'],
            visuals: { arrows: [['f6', 'c3', 'g']], squares: [['e1', 'r'], ['a1', 'r']] },
          }, {
            move: 'Qxa1+',
            text: ['White blocked the check, so the rook is yours.'],
            visuals: { arrows: [['c3', 'a1', 'g']] },
          }],
          done: ['Before every move, look for a king and a rook on squares one queen move can attack.'],
        },
      ],
      takeaway: [
        'Look for a fork before you play the next developing move.',
        'Kings and rooks in the corner are easy targets.',
        'A pawn move that opens a diagonal to a king can give the queen a fork.',
      ],
    },
  ],
};
