// Making a plan: see pawn-structure.mjs. The engine can't judge "a good plan", so each scene is a position where the thing being counted
// (weak pawns, the least mobile piece) is confirmed by code, and the move that follows from it is the engine's clear best.
export default {
  course: 'making-a-plan',
  lessons: [
    {
      id: 'count-first',
      intro: [
        'Before you decide what to do, count what is on the board.',
        'Count the pawns, and look for pawns that nothing can defend.',
        'Then ask whose king and pieces are closer to the weakness.',
      ],
      scenes: [{
        id: 'count-the-pawns', role: 'lesson', title: 'Count, then walk',
        fen: '8/6p1/p3p2p/4P2P/k1K3P1/8/8/8 w - - 0 37',
        steps: [
          {
            move: 'Kc5', features: [['isolatedPawns', 'b', 'a6'], ['isolatedPawns', 'b', 'e6']], reply: 'a5',
            text: [
              'This is from a real game.',
              'Count first. White has three pawns, on e5, g4 and h5. Black has four, on a6, e6, g7 and h6.',
              'The black pawns on a6 and e6 are isolated: no pawn can defend them.',
              'Your king is two steps from the pawn on e6, and the black king is far away on the other side.',
              'So the plan is to walk the king to e6.',
            ],
            visuals: { arrows: [['c4', 'c5', 'g']], squares: [['e6', 'r'], ['a6', 'r']], note: 'Red: the isolated pawns.' },
          },
          {
            move: 'Kd6', reply: 'Kb3',
            text: ['Black pushed a pawn, which does not help.', 'Keep walking: the king goes to d6, next to the pawn.'],
            visuals: { arrows: [['c5', 'd6', 'g']], squares: [['e6', 'r']] },
          },
          {
            move: 'Kxe6',
            text: ['Black\'s king ran off to the other side.', 'Take the pawn that nothing could defend.'],
            visuals: { arrows: [['d6', 'e6', 'g']] },
          },
        ],
        done: ['You won a pawn, and your king is in the middle of Black\'s position.', 'The count told you the plan before you moved: attack the weak pawn with the closest piece.'],
      }],
      takeaway: [
        'Count the pawns and find any that nothing defends.',
        'Ask which side\'s king and pieces are closer to them.',
        'The plan is usually to attack the weakness with the piece that can reach it first.',
      ],
    },
    {
      id: 'worst-piece',
      intro: [
        'Find your worst piece: the one with the fewest moves.',
        'Improving it is almost always a good plan, because the rest of your army is already working.',
        'Often the worst piece is also the one in the way of something else.',
      ],
      scenes: [
        {
          id: 'the-knight-on-b8', role: 'lesson', title: 'The knight that blocks the rook',
          fen: 'Qn1r4/p2p1pk1/3P1np1/1qp3Np/7P/8/PP3PP1/R3R1K1 b - - 0 24',
          steps: [{
            move: 'Nc6', features: [['worstPiece', 'b', 'b8']], reply: 'Qxd8', replyMargin: 300,
            text: [
              'This is from a real game.',
              'Count your pieces\' moves. The knight on b8 has two, fewer than any other piece you have.',
              'It is also standing between your rook on d8 and the white queen on a8.',
              'Move it to c6, and the rook attacks the queen.',
            ],
            visuals: { arrows: [['b8', 'c6', 'g']], squares: [['b8', 'y'], ['a8', 'r'], ['d8', 'b']], note: 'Yellow: the worst piece. Red: the queen. Blue: the rook it unblocks.' },
          }, {
            move: 'Nxd8',
            text: ['White took the rook, because the queen was attacked.', 'Take the queen.'],
            visuals: { arrows: [['c6', 'd8', 'g']] },
          }],
          done: ['You gave a rook and won a queen.', 'Moving the worst piece was the plan, and it opened the line for the rook.'],
        },
        {
          id: 'the-bishop-on-c8', role: 'lesson', title: 'The bishop with one move',
          fen: '1Qb4r/3p1kpp/p1q2p2/4p3/8/8/P1P2PPP/3RR1K1 b - - 5 25',
          steps: [{
            move: 'Bb7', features: [['worstPiece', 'b', 'c8']], reply: 'Qxb7', replyMargin: 300,
            text: [
              'This is from a real game.',
              'Your bishop on c8 has one move, fewer than any other piece you have.',
              'It also stands between your rook on h8 and the white queen on b8.',
              'Move it to b7, and the rook attacks the queen.',
            ],
            visuals: { arrows: [['c8', 'b7', 'g']], squares: [['c8', 'y'], ['b8', 'r'], ['h8', 'b']], note: 'Yellow: the worst piece. Red: the queen. Blue: the rook it unblocks.' },
          }, {
            move: 'Qxb7',
            text: ['White took the bishop with the queen.', 'Your queen takes back, and the white queen is gone.'],
            visuals: { arrows: [['c6', 'b7', 'g']] },
          }],
          done: ['The bishop that could hardly move was the key to the position.', 'Before you plan anything else, find the piece with the fewest moves.'],
        },
      ],
      takeaway: [
        'Count the moves of each of your pieces.',
        'Improve the one with the fewest.',
        'Check whether it is blocking another piece of yours.',
      ],
    },
    {
      id: 'attack-the-weakness',
      intro: [
        'Once you have found a weakness, put your pieces on it.',
        'Rooks and the king are the best attackers, because they can reach a pawn from the side or from behind.',
        'A backward pawn on a half-open file is the classic target.',
      ],
      scenes: [{
        id: 'rook-on-the-seventh-attacks', role: 'lesson', title: 'Aim the rook at the weak pawn',
        fen: '8/2R2p2/4p3/4Pk2/3Pr3/4K3/8/8 w - - 2 43',
        steps: [
          {
            move: 'Kd3', features: [['backwardPawns', 'b', 'f7']], reply: 'Re1',
            text: [
              'This is from a real game.',
              'Black\'s pawn on f7 is backward: the pawn on e6 has gone past it, and your pawn on e5 covers f6.',
              'Your rook is already on the seventh rank, aiming at it.',
              'First deal with the check, and attack the rook on e4 at the same time.',
            ],
            visuals: { arrows: [['e3', 'd3', 'g']], squares: [['f7', 'r'], ['e5', 'b'], ['c7', 'b']], note: 'Red: the backward pawn. Blue: your pawn and your rook.' },
          },
          {
            move: 'Rxf7+',
            text: ['The rook on e1 left the pawn on f7 alone.', 'Take it, with check.'],
            visuals: { arrows: [['c7', 'f7', 'g']] },
          },
        ],
        done: ['The pawn on f7 had no defender, so the rook took it for free.', 'A rook on the seventh and a backward pawn are a strong combination.'],
      }],
      takeaway: [
        'Attack the weakness with your rook or your king.',
        'Look for pawns that nothing defends.',
        'Make sure your own king is safe before you go after it.',
      ],
    },
  ],
};
