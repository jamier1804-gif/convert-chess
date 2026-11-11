// Pawn breaks: see pawn-structure.mjs for the format. One lesson is taught here (the minority attack); the rest of the course is puzzles.
import { Chess } from 'chess.js';

const after = (line) => { const g = new Chess(); for (const san of line.split(/\s+/)) g.move(san); return g.fen(); };

export default {
  course: 'pawn-breaks',
  lessons: [
    {
      id: 'minority-attack',
      intro: [
        'In the minority attack, you push fewer pawns at more of the enemy\'s.',
        'Two pawns on one wing march at three, to trade one off and leave a weakness behind.',
        'It is a standard plan in the Queen\'s Gambit Exchange.',
      ],
      scenes: [
        {
          id: 'qgd-exchange', role: 'lesson', title: 'Two pawns against three',
          fen: after('d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 O-O Bd3 Nbd7 Nge2 Re8 O-O Nf8'),
          steps: [
            {
              move: 'Rb1', slack: 150, reply: 'Ng6',
              text: [
                'White has two pawns on the queenside, on a2 and b2, and Black has three, on a7, b7 and c7.',
                'Bring the rook to the b-file, so it supports a pawn push.',
              ],
              visuals: { arrows: [['a1', 'b1', 'g']], squares: [['b2', 'y']], note: 'Yellow: the pawn that will advance.' },
            },
            {
              move: 'b4', slack: 150, reply: 'a6',
              text: [
                'Push the b-pawn.',
                'It heads for b5, to trade with the c6 or a6 pawn and leave Black\'s pawn structure damaged.',
              ],
              visuals: { arrows: [['b2', 'b4', 'g']], squares: [['b7', 'r'], ['c7', 'r']], note: 'Red: the pawns it will attack.' },
            },
            {
              move: 'a4', slack: 150,
              text: [
                'Support it with the a-pawn.',
                'Then b5 comes, and the pawn structure on the queenside opens.',
              ],
              visuals: { arrows: [['a2', 'a4', 'g']], squares: [['b5', 'y']], note: 'Yellow: the square the pawns head for.' },
            },
          ],
          done: ['Two pawns pushing at three can leave a weak pawn behind.', 'That is the minority attack.'],
        },
      ],
      takeaway: [
        'Push your two pawns against their three.',
        'Trade a pawn to leave a weakness.',
        'Support the push with a rook on the open file.',
      ],
    },
  ],
};
