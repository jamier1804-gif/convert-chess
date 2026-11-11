// Opening traps: three famous ones, each from a real line, checked move by move by scripts/build-teach.mjs.
import { Chess } from 'chess.js';

/** The position after a line of SAN moves from the start. */
const after = (line) => {
  const game = new Chess();
  for (const san of line.split(' ')) game.move(san);
  return game.fen();
};

export default {
  course: 'opening-traps',
  lessons: [
    {
      id: 'scholars-mate',
      intro: [
        'The scholar\'s mate is the quickest trap in chess: the queen and bishop aim at f7.',
        'At the start, f7 is guarded only by the king, so two attackers are enough to mate.',
        'Learn to spot it, and to stop it with a developing move.',
      ],
      scenes: [
        {
          id: 'the-natural-move', role: 'experiment', title: 'A move that looks natural',
          fen: after('e4 e5 Qh5 Nc6 Bc4'),
          steps: [{
            move: 'Nf6', flawed: true, reply: 'Qxf7#',
            text: [
              'White has brought the queen and the bishop out early.',
              'Both aim at the pawn on f7.',
              'A knight to f6 attacks the queen, so it looks natural.',
            ],
            after: [
              'The knight attacks the queen, but it does not defend f7.',
              'The queen takes on f7, and the bishop on c4 protects it.',
              'The king cannot take back. It is checkmate.',
            ],
            visuals: { arrows: [['h5', 'f7', 'r'], ['c4', 'f7', 'r']], squares: [['f7', 'r']], note: 'Red: the queen and the bishop both aim at f7.' },
          }],
        },
        {
          id: 'chase-the-queen', role: 'lesson', title: 'Chase the queen away',
          fen: after('e4 e5 Qh5 Nc6 Bc4'),
          steps: [{
            move: 'g6', slack: 80, reply: 'Qf3',
            text: [
              'The queen and the bishop both aim at f7.',
              'A pawn on g6 attacks the queen and stops it taking on f7.',
              'The queen has to move, and you keep developing.',
            ],
            visuals: { arrows: [['g7', 'g6', 'g']], squares: [['f7', 'r']], note: 'Red: the square they are aiming at.' },
          }, {
            move: 'Nf6', slack: 80,
            text: [
              'The queen went to f3 and still aims at f7.',
              'A knight to f6 develops a piece and blocks the queen\'s line.',
            ],
            visuals: { arrows: [['g8', 'f6', 'g']], squares: [['f7', 'y']], note: 'Yellow: f7, now covered.' },
          }],
          done: ['You stopped the mate and kept developing.', 'Always ask what a queen and a bishop are aiming at.'],
        },
        {
          id: 'guard-f7', role: 'test', title: 'Guard f7',
          ask: ['Black to move.', 'The queen and the bishop threaten mate on f7.', 'Stop it.'],
          fen: after('e4 e5 Bc4 Nc6 Qf3'),
          steps: [{
            move: 'Qe7', slack: 60, hint: 'A piece has to guard f7 or the queen has to be blocked.',
            text: ['The queen on e7 guards the pawn on f7.', 'Black can also play Nh6 or Nd4. What matters is that f7 is covered.'],
            visuals: { arrows: [['d8', 'e7', 'g']], squares: [['f7', 'y']], note: 'Yellow: the pawn that is now guarded.' },
          }],
          done: ['Before you develop, check what your opponent is aiming at.'],
        },
      ],
      takeaway: [
        'A queen and a bishop aimed at f7 threaten mate.',
        'A pawn or a piece that guards f7 stops it.',
        'Do not develop a knight that ignores the threat.',
      ],
    },
    {
      id: 'legalls-trap',
      intro: [
        'Legall\'s trap is one of the oldest in chess.',
        'White leaves the queen to be taken, because the bishop and the knight then mate.',
        'Learn the pattern, and learn why a free queen is a reason to stop and think.',
      ],
      scenes: [
        {
          id: 'the-bait', role: 'lesson', title: 'Give up the queen',
          fen: after('e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6'),
          steps: [
            {
              move: 'Nxe5', slack: 80, reply: 'Bxd1', replyMargin: 100000,
              text: [
                'Black has pinned your knight on f3 to the queen with the bishop on g4.',
                'Black\'s last move, g6, left the pawn on e5 looking weak.',
                'Take it with the knight, and let Black take your queen.',
              ],
              visuals: { arrows: [['f3', 'e5', 'g']], squares: [['d1', 'r']], note: 'Red: the queen you are offering.' },
            },
            {
              move: 'Bxf7+', reply: 'Ke7', replyMargin: 100000,
              text: ['Black took the queen.', 'Now your bishop takes on f7, with check.', 'The king has only one square.'],
              visuals: { arrows: [['c4', 'f7', 'g']] },
            },
            {
              move: 'Nd5#', claim: 'checkmate',
              text: ['The king on e7 has no way out.', 'Your knight on d5 gives check, and your pieces cover every square around it.'],
              visuals: { arrows: [['c3', 'd5', 'g']], squares: [['e7', 'r']], note: 'Red: the king, boxed in by its own pieces.' },
            },
          ],
          done: ['You gave up a queen and mated with a bishop and two knights.', 'The bishop on g4 was pinning your knight, but the pin was a mirage.'],
        },
        {
          id: 'dont-take-it', role: 'experiment', title: 'A queen for free',
          fen: after('e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5'),
          steps: [{
            move: 'Bxd1', flawed: true, reply: 'Bxf7+',
            text: [
              'White has just played Nxe5 and left the queen to be taken.',
              'A free queen is hard to resist, so take it.',
            ],
            after: [
              'White gave up the queen on purpose.',
              'Bxf7+ drives the king to e7, and Nd5 is checkmate.',
              'If a queen is on offer for nothing, ask why.',
            ],
            visuals: { arrows: [['g4', 'd1', 'g']], squares: [['f7', 'r']], note: 'Red: the pawn the bishop takes next, with check.' },
          }],
        },
        {
          id: 'find-the-shot', role: 'test', title: 'Find the shot',
          ask: ['White to move.', 'Black has pinned your knight and played g6.', 'Is there a way to punish it?'],
          fen: after('e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6'),
          steps: [{
            move: 'Nxe5', slack: 80, hint: 'Think about giving up the queen.', reply: 'Bxd1', replyMargin: 100000,
            text: ['The knight takes on e5.', 'If Black takes your queen, Bxf7+ and Nd5 is mate.'],
            visuals: { arrows: [['f3', 'e5', 'g']], squares: [['d1', 'r']], note: 'Red: the queen on offer.' },
          }, {
            move: 'Bxf7+', reply: 'Ke7', replyMargin: 100000,
            text: ['Black took the queen.', 'Take on f7 with check.'],
            visuals: { arrows: [['c4', 'f7', 'g']] },
          }, {
            move: 'Nd5#', claim: 'checkmate',
            text: ['The king has no squares left.'],
            visuals: { arrows: [['c3', 'd5', 'g']] },
          }],
          done: ['A queen sacrifice can be the key to a mating net.'],
        },
      ],
      takeaway: [
        'Legall\'s trap: Nxe5 offers the queen, and Bxf7+ and Nd5 mate.',
        'A pin can be a bluff if the pinned piece moves with a bigger threat.',
        'When your opponent leaves a queen hanging, check what they threaten.',
      ],
    },
    {
      id: 'elephant-trap',
      intro: [
        'The Elephant trap catches White in the Queen\'s Gambit Declined.',
        'White wins what looks like a free pawn on d5, and loses a piece.',
        'If you play Black, you can set it. If you play White, you can avoid it.',
      ],
      scenes: [
        {
          id: 'the-free-pawn', role: 'experiment', title: 'A free pawn',
          fen: after('d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5'),
          steps: [{
            move: 'Nxd5', flawed: true, reply: 'Nxd5',
            text: [
              'The pawn on d5 looks undefended.',
              'Your knight on c3 can take it, and the knight on f6 looks pinned to the queen by your bishop.',
            ],
            after: [
              'The knight on f6 took yours, so the pin was only an illusion.',
              'If your bishop takes the queen, Black checks with Bb4+ and wins it all back.',
              'You end a piece down for a pawn.',
            ],
            visuals: { arrows: [['c3', 'd5', 'g']], squares: [['d8', 'y']], note: 'Yellow: the queen the bishop on g5 attacks.' },
          }],
        },
        {
          id: 'the-trap', role: 'lesson', title: 'Take the knight',
          fen: after('d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 Nxd5'),
          steps: [
            {
              move: 'Nxd5', reply: 'Bxd8',
              text: [
                'White took the pawn on d5.',
                'Take the knight with your knight.',
                'The bishop will take your queen, but you will get more than you give.',
              ],
              visuals: { arrows: [['f6', 'd5', 'g']], squares: [['d8', 'r']], note: 'Red: your queen, which the bishop takes.' },
            },
            {
              move: 'Bb4+', reply: 'Qd2',
              text: ['White took your queen.', 'Before you take anything back, give check with the bishop.'],
              visuals: { arrows: [['f8', 'b4', 'g']] },
            },
            {
              move: 'Bxd2+', slack: 60, reply: 'Kxd2',
              text: ['White has to deal with the check.', 'Take the queen.'],
              visuals: { arrows: [['b4', 'd2', 'g']] },
            },
            {
              move: 'Kxd8',
              text: ['The king takes the bishop on d8.', 'You have won a queen, a knight and a bishop for a queen and a knight.'],
              visuals: { arrows: [['e8', 'd8', 'g']] },
            },
          ],
          done: ['Black finishes a piece ahead.', 'The check first is what makes the trap work.'],
        },
        {
          id: 'check-first', role: 'test', title: 'Check first',
          ask: ['Black to move.', 'White has just taken your queen with the bishop.', 'Do not take it back yet.'],
          fen: after('d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 Nxd5 Nxd5 Bxd8'),
          steps: [{
            move: 'Bb4+', reply: 'Qd2', hint: 'Which check wins back the queen?',
            text: ['The check forces White to block.', 'After Qd2, the bishop takes the queen with check.'],
            visuals: { arrows: [['f8', 'b4', 'g']] },
          }, {
            move: 'Bxd2+', slack: 60, reply: 'Kxd2',
            text: ['Now the bishop takes the queen.'],
            visuals: { arrows: [['b4', 'd2', 'g']] },
          }, {
            move: 'Kxd8',
            text: ['The king takes the bishop, and Black is a piece up.'],
            visuals: { arrows: [['e8', 'd8', 'g']] },
          }],
          done: ['A check in between can win back everything.'],
        },
      ],
      takeaway: [
        'The Elephant trap: after Nxd5, Black plays Nxd5, and Bb4+ wins the bishop.',
        'A check in between decides the line.',
        'If you play White, do not rush to take the pawn on d5.',
      ],
    },
  ],
};
