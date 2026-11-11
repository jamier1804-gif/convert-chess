// Bishop or knight?: see pawn-structure.mjs for the format. Positions come from real opening lines, so they are reachable by legal
// moves; the engine checks that each taught move is among the best, and `features` confirms the structural claim with code.
import { Chess } from 'chess.js';

const after = (line) => { const g = new Chess(); for (const san of line.split(/\s+/)) g.move(san); return g.fen(); };

export default {
  course: 'minor-pieces',
  lessons: [
    {
      id: 'bishop-pair',
      intro: [
        'Two bishops work well together: they cover squares of both colours.',
        'That makes the pair worth more than its points, especially when the position opens up.',
        'You can often win it by making your opponent trade a bishop for a knight.',
      ],
      scenes: [
        {
          id: 'win-the-pair', role: 'lesson', title: 'Win the bishop pair',
          fen: after('d4 Nf6 c4 e6 Nc3 Bb4'),
          steps: [
            {
              move: 'a3', slack: 120, reply: 'Bxc3+',
              text: [
                'Black\'s bishop pins your knight.',
                'Ask it a question: a pawn on a3 attacks it.',
                'It has to take on c3 or retreat, and Black usually takes.',
              ],
              visuals: { arrows: [['a2', 'a3', 'g']], squares: [['b4', 'r']], note: 'Red: the bishop you are attacking.' },
            },
            {
              move: 'bxc3', slack: 120, reply: 'c5',
              text: [
                'Take back with the pawn.',
                'Black has given up a bishop for a knight, and you still have both of yours.',
                'Your pawns are doubled on the c-file, but two bishops are worth more than that.',
              ],
              visuals: { arrows: [['b2', 'c3', 'g']], squares: [['c1', 'y'], ['f1', 'y']], note: 'Yellow: your two bishops.' },
            },
            {
              move: 'e3', slack: 120,
              text: [
                'Now build a solid centre, and open the bishops\' diagonals.',
                'Aim to open the position with e4 or f3 and e4 later. Bishops need open lines.',
              ],
              visuals: { arrows: [['e2', 'e3', 'g']], squares: [['c1', 'y'], ['f1', 'y']] },
            },
          ],
          done: ['You gave up a little structure and got the bishop pair.', 'Now open the position, because that is where two bishops are strongest.'],
        },
      ],
      takeaway: [
        'Two bishops cover both colours of squares.',
        'The pair is strongest when the position opens.',
        'Ask a bishop a question, and it may trade for a knight.',
      ],
    },
    {
      id: 'knight-outpost',
      intro: [
        'A knight is at its best on a square no enemy pawn can attack.',
        'That square is called an outpost, and the knight there cannot be chased away.',
        'A bishop cannot do the same, because it is easily traded off.',
      ],
      scenes: [
        {
          id: 'sveshnikov-d5', role: 'lesson', title: 'A knight no pawn can chase',
          fen: after('e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6 Bg5 a6 Na3 b5'),
          steps: [
            {
              move: 'Nd5', slack: 120, features: [['outposts', 'w', 'd5']], reply: 'Be7',
              text: [
                'Black has played e5 and d6, and the c-pawn is gone.',
                'No black pawn can ever attack d5.',
                'Put the knight there. It cannot be chased away.',
              ],
              visuals: { arrows: [['c3', 'd5', 'g']], squares: [['d5', 'g'], ['c6', 'r'], ['e6', 'r']], note: 'Red: the squares Black\'s pawns would need to attack d5.' },
            },
            {
              move: 'Bxf6', slack: 120, reply: 'Bxf6',
              text: [
                'Trade the bishop for the knight on f6.',
                'That removes the piece that could challenge d5, and the knight stays.',
              ],
              visuals: { arrows: [['g5', 'f6', 'g']], squares: [['f6', 'r']], note: 'Red: the knight that could challenge d5.' },
            },
            {
              move: 'c3', slack: 120,
              text: [
                'Now support the knight with a pawn on c3.',
                'Black cannot remove the knight, so it dominates the centre.',
              ],
              visuals: { arrows: [['c2', 'c3', 'g']], squares: [['d5', 'b']], note: 'Blue: the knight that stays on d5.' },
            },
          ],
          done: ['Your knight sits on d5 for the rest of the game.', 'A knight on an outpost is often worth more than a bishop.'],
        },
      ],
      takeaway: [
        'An outpost is a square no enemy pawn can attack.',
        'A knight there cannot be chased away.',
        'Trade off the pieces that can challenge it.',
      ],
    },
  ],
};
