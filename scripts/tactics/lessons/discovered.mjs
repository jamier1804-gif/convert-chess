// Discovered attacks and double check: see forks.mjs for the format and what is checked.
export default {
  course: 'discovered',
  lessons: [
    {
      id: 'discovered-check',
      intro: [
        'A discovered check moves one piece to uncover a check from another piece behind it.',
        'The opponent has to answer the check, so the piece that moved gets a free move.',
        'Use that free move to capture something or attack something big.',
      ],
      scenes: [
        {
          id: 'take-the-queen', role: 'lesson', title: 'A free capture',
          fen: 'rnbq1rk1/ppp3p1/5bpB/3R4/2B1p3/2P4P/PPP2PP1/2K4R w - - 0 14',
          steps: [
            {
              move: 'Rxd8+', claim: 'discoveredCheck', minCp: 150, reply: 'Kh7',
              text: [
                'This is from a real game.',
                'Your rook on d5 stands between your bishop on c4 and the black king on g8.',
                'If the rook moves, the bishop gives check.',
                'The rook can move with a capture: it takes the queen on d8.',
              ],
              visuals: { arrows: [['d5', 'd8', 'g']], squares: [['g8', 'r'], ['c4', 'b']], note: 'Blue: the bishop that gives the check.' },
            },
            {
              move: 'Rxf8',
              text: ['Black had to answer the check, so nobody could take your rook.', 'Take the rook on f8.'],
              visuals: { arrows: [['d8', 'f8', 'g']] },
            },
          ],
          done: ['The queen and then a rook, all on one free move.', 'Black was busy with the check and could not stop either capture.'],
        },
        {
          id: 'block-and-uncover', role: 'lesson', title: 'Blocking and uncovering',
          fen: '4Q1k1/1p5p/p5p1/3b4/PP5P/5r2/5PK1/8 b - - 1 39',
          steps: [
            {
              move: 'Rf8+', claim: 'discoveredCheck', minCp: 300, reply: 'Kg3', replyMargin: 60,
              text: [
                'This is from a real game.',
                'Your king is in check from the queen on e8.',
                'Your rook on f3 stands in front of your bishop on d5, which points at the white king on g2.',
                'Block the check on f8, and the move uncovers a check from your bishop.',
              ],
              visuals: { arrows: [['f3', 'f8', 'g']], squares: [['g2', 'r'], ['e8', 'y']], note: 'Yellow: the queen that is checking you.' },
            },
            {
              move: 'Rxe8',
              text: ['White had to answer the bishop\'s check.', 'That leaves the queen on e8 for you to take.'],
              visuals: { arrows: [['f8', 'e8', 'g']] },
            },
          ],
          done: ['One move blocked a check and gave one.', 'White never had time to take your rook.'],
        },
        {
          id: 'find-the-discovered-check', role: 'test', title: 'Find the discovered check',
          ask: ['White to move.', 'A knight move uncovers a check and attacks a piece.', 'Find it.'],
          fen: '8/p1p3kp/2r5/8/P5Nn/4P3/7P/6RK w - - 0 29',
          steps: [{
            move: 'Ne5+', claim: 'discoveredCheck', minCp: 300, reply: 'Rg6', hint: 'Your rook on g1 points at the black king.',
            text: ['The knight moves away and the rook on g1 gives check.', 'On e5 the knight also attacks the rook on c6, so Black can only answer one of them.'],
            visuals: { arrows: [['g4', 'e5', 'g']], squares: [['g7', 'r'], ['c6', 'r']] },
          }],
          done: ['Before every move, look for one of your pieces that is blocking another one.'],
        },
      ],
      takeaway: [
        'Look for a piece of yours that blocks a line to the enemy king.',
        'Move it with a capture or an attack, because the check cannot be ignored.',
        'The best discovered checks win something on the move itself.',
      ],
    },
    {
      id: 'discovered-attack',
      intro: [
        'A discovered attack moves one piece to open a line for another piece.',
        'The piece that moves attacks something too, so there are two threats at once.',
        'If the piece that moves gives check, the opponent has no time to answer the second threat.',
      ],
      scenes: [
        {
          id: 'queen-behind-the-rook', role: 'lesson', title: 'The queen behind the rook',
          fen: '2k5/pp3p1p/2p1p3/4p3/4q3/1KPR4/PP3r1P/1Q6 w - - 0 25',
          steps: [
            {
              move: 'Rd8+', claim: 'discoveredAttack', minCp: 250, reply: 'Kxd8',
              text: [
                'This is from a real game.',
                'Your queen on b1 and the black queen on e4 are on the same diagonal.',
                'Your rook on d3 stands in between.',
                'Move the rook with check, and your queen attacks theirs.',
              ],
              visuals: { arrows: [['d3', 'd8', 'g']], squares: [['b1', 'b'], ['e4', 'r']], note: 'Blue: your queen. Red: the queen it attacks.' },
            },
            {
              move: 'Qxe4',
              text: ['The king took your rook, which was the only way to answer the check.', 'Now take the queen.'],
              visuals: { arrows: [['b1', 'e4', 'g']] },
            },
          ],
          done: ['You gave a rook and won a queen.', 'The check meant Black could not save the queen.'],
        },
        {
          id: 'rook-behind-the-bishop', role: 'lesson', title: 'The rook behind the bishop',
          fen: '8/1r2kpp1/pB2p2p/2PnP3/8/1R6/5PPP/5K2 w - - 5 31',
          steps: [
            {
              move: 'Bd8+', claim: 'discoveredAttack', minCp: 250, reply: 'Kxd8',
              text: [
                'This is from a real game.',
                'Your rook on b3 points up the b-file at the black rook on b7.',
                'Your bishop on b6 is in the way.',
                'Move the bishop with check, and the rook attacks the rook.',
              ],
              visuals: { arrows: [['b6', 'd8', 'g']], squares: [['b3', 'b'], ['b7', 'r']], note: 'Blue: your rook. Red: the rook it attacks.' },
            },
            {
              move: 'Rxb7',
              text: ['The king had to take the bishop.', 'Now your rook takes theirs.'],
              visuals: { arrows: [['b3', 'b7', 'g']] },
            },
          ],
          done: ['You gave a bishop and won a rook.', 'The discovered attack worked because the move that opened the line was a check.'],
        },
        {
          id: 'find-the-discovered-attack', role: 'test', title: 'Find the discovered attack',
          ask: ['White to move.', 'A bishop move with check uncovers an attack on the black queen.', 'Find it.'],
          fen: '1n1r2k1/p1r2pp1/1p1qpb1p/8/7P/3B4/3R1PP1/1Q1KN2R w - - 2 31',
          steps: [{
            move: 'Bh7+', claim: 'discoveredAttack', minCp: 100, reply: 'Kh8', hint: 'Your rook on d2 points at the black queen.',
            text: ['The bishop moves out of the way with check.', 'Your rook on d2 now attacks the queen on d6.'],
            visuals: { arrows: [['d3', 'h7', 'g']], squares: [['d2', 'b'], ['d6', 'r']] },
          }],
          done: ['Before every move, ask which of your pieces is blocking another one.'],
        },
      ],
      takeaway: [
        'Look for two of your pieces on one line, with the front one in the way.',
        'Move the front piece with check, so the second threat cannot be answered.',
        'The piece that moves can be given up, if the piece it uncovers wins more.',
      ],
    },
    {
      id: 'double-check',
      intro: [
        'A double check is a check from two pieces at once.',
        'You cannot block it or capture both checking pieces, so the king has to move.',
        'If the king has nowhere to go, a double check is checkmate.',
      ],
      scenes: [
        {
          id: 'bishop-uncovers-queen', role: 'lesson', title: 'Bishop and queen',
          fen: '6k1/1pp1r3/p2p3p/3P4/2PbPpBq/PP3P2/3N2QP/7K w - - 1 36',
          steps: [
            {
              move: 'Be6+', claim: 'doubleCheck', minCp: 5000, reply: 'Kh8',
              text: [
                'This is from a real game.',
                'Your queen on g2 points at the black king on g8, with your bishop on g4 in between.',
                'Move the bishop to e6, and it gives check as well.',
                'The queen and the bishop both check, so the king must move.',
              ],
              visuals: { arrows: [['g4', 'e6', 'g']], squares: [['g8', 'r'], ['g2', 'b']], note: 'Blue: the queen that gives the second check.' },
            },
            {
              move: 'Qg8#',
              text: ['The king stepped into the corner.', 'Now the queen lands on g8, and the bishop on e6 guards it.'],
              visuals: { arrows: [['g2', 'g8', 'g']], squares: [['e6', 'b']] },
            },
          ],
          done: ['Checkmate.', 'The double check left the king only one square, and that was the wrong one.'],
        },
        {
          id: 'knight-uncovers-rook', role: 'lesson', title: 'Knight and rook',
          fen: '5r1k/1p4pp/1B6/8/1P2Q1N1/P6P/5PP1/3rn1K1 b - - 0 29',
          steps: [{
            move: 'Nf3#', claim: 'doubleCheck', minCp: 5000,
            text: [
              'This is from a real game.',
              'Your rook on d1 points along the first rank at the white king on g1.',
              'Your knight on e1 is in the way.',
              'Move the knight to f3, and it gives check too.',
              'The king cannot escape both checks.',
            ],
            visuals: { arrows: [['e1', 'f3', 'g']], squares: [['g1', 'r'], ['d1', 'b']], note: 'Blue: the rook that gives the second check.' },
          }],
          done: ['Checkmate.', 'The rook covers the first rank, and the knight covers h2.'],
        },
        {
          id: 'find-the-double-check', role: 'test', title: 'Find the double check',
          ask: ['White to move.', 'One move gives check with two pieces, and it is checkmate.', 'Find it.'],
          fen: 'r2q2kr/ppp3pp/4R3/4N3/3n4/BQ6/P4PPP/b5K1 w - - 2 17',
          steps: [{
            move: 'Re8#', claim: 'doubleCheck', minCp: 5000, hint: 'Your queen on b3 points at the king, with your rook in the way.',
            text: ['The rook moves to e8 and gives check along the eighth rank.', 'It also uncovers the queen on b3, which gives check along the diagonal.'],
            visuals: { arrows: [['e6', 'e8', 'g']], squares: [['g8', 'r'], ['b3', 'b']] },
          }],
          done: ['Before every move, look for a king that two of your pieces can check at once.'],
        },
      ],
      takeaway: [
        'Look for a piece that blocks another piece\'s line to the king.',
        'Move it so that it checks too.',
        'A double check can only be answered by a king move.',
      ],
    },
  ],
};
