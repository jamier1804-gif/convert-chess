// King safety: see pawn-structure.mjs for the format. Positions come from real opening lines, and the engine checks each taught move.
import { Chess } from 'chess.js';

const after = (line) => { const g = new Chess(); for (const san of line.split(/\s+/)) g.move(san); return g.fen(); };

export default {
  course: 'king-safety',
  lessons: [
    {
      id: 'opposite-castling',
      intro: [
        'When the two kings castle on opposite sides, each player attacks the other\'s king.',
        'The pawns in front of your own king stay where they are, and the pawns in front of the enemy king advance.',
        'It becomes a race, so every move has to count.',
      ],
      scenes: [
        {
          id: 'pawn-storm', role: 'lesson', title: 'Push the pawns at the king',
          fen: after('e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6 O-O-O Nxd4 Bxd4 Be6'),
          steps: [
            {
              move: 'h4', slack: 120, reply: 'Qa5',
              text: [
                'You castled long and Black castled short.',
                'Your king is on the queenside, so the kingside pawns are free to advance.',
                'Push the h-pawn toward Black\'s king.',
              ],
              visuals: { arrows: [['h2', 'h4', 'g']], squares: [['g8', 'r']], note: 'Red: the king you are attacking.' },
            },
            {
              move: 'Kb1', slack: 120, reply: 'Rfc8',
              text: [
                'Black counterattacks on your side, with the queen and the rook.',
                'Step the king off the c-file, out of the way of a rook check.',
              ],
              visuals: { arrows: [['c1', 'b1', 'g']], squares: [['c1', 'y']], note: 'Yellow: the square the king leaves.' },
            },
            {
              move: 'a3', slack: 120,
              text: [
                'Black\'s queen and rook now press on your king.',
                'Before you push again, make sure your own king is safe.',
                'The pawn move to a3 gives the king the a2 square to run to.',
              ],
              visuals: { arrows: [['a2', 'a3', 'g']], squares: [['a2', 'y']], note: 'Yellow: the square the king gains.' },
            },
          ],
          done: ['You pushed at their king, and checked your own was safe.', 'In a race, count both kings before every move.'],
        },
      ],
      takeaway: [
        'When kings castle on opposite sides, attack with the pawns on the side of the enemy king.',
        'Leave your own pawn shield where it is.',
        'It is a race, so do not waste a move.',
      ],
    },
  ],
};
