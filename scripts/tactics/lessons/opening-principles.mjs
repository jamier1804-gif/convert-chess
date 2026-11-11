// Opening principles: see forks.mjs for the format and what is checked. Positions are built
// from the move lists below, so every position in a scene is reachable by legal moves.
import { Chess } from 'chess.js';

const START = new Chess().fen();
const after = (line) => { const g = new Chess(); for (const san of line.split(/\s+/)) g.move(san); return g.fen(); };

export default {
  course: 'opening-principles',
  lessons: [
    {
      id: 'centre',
      intro: [
        'The four central squares are d4, e4, d5 and e5.',
        'Pieces in or aimed at the centre can reach both sides of the board quickly.',
        'That is why most games begin with 1.e4 or 1.d4.',
      ],
      scenes: [
        {
          id: 'e4-then-d4', role: 'lesson', title: 'Take the centre, then challenge it', fen: START,
          steps: [
            {
              move: 'e4', reply: 'e5',
              text: [
                'Start by putting a pawn on e4.',
                'It controls d5 and f5, so black pieces cannot settle there easily.',
                'It also opens lines for your queen and your bishop.',
              ],
              visuals: { arrows: [['e2', 'e4', 'g']], squares: [['d5', 'y'], ['f5', 'y']], note: 'Yellow: the squares the pawn controls.' },
            },
            {
              move: 'Nf3', reply: 'Nc6',
              text: [
                'Now bring a knight toward the centre.',
                'On f3 it attacks the black pawn on e5.',
                'It also covers d4, the square you want to use next.',
              ],
              visuals: { arrows: [['g1', 'f3', 'g']], squares: [['e5', 'r'], ['d4', 'y']], note: 'Red: the pawn it attacks. Yellow: a central square it covers.' },
            },
            {
              move: 'd4', reply: 'exd4',
              text: [
                'A second central pawn challenges the first one.',
                'The pawn on d4 attacks the pawn on e5.',
              ],
              visuals: { arrows: [['d2', 'd4', 'g']], squares: [['e5', 'r']], note: 'Red: the pawn it attacks.' },
            },
            {
              move: 'Nxd4',
              text: [
                'Take back with the knight.',
                'It lands on a central square, and your pawn on e4 is still in the middle.',
              ],
              visuals: { arrows: [['f3', 'd4', 'g']] },
            },
          ],
          done: ['You have a pawn on e4 and a knight on d4, both in the centre.', 'That is the plan: occupy the centre, then challenge the opponent\'s share of it.'],
        },
        {
          id: 'answer-d4', role: 'test', title: 'Answer in the centre',
          ask: ['White has played d4.', 'Answer by putting a pawn in the centre.'],
          fen: after('d4'),
          steps: [{
            move: 'd5', hint: 'A pawn on d5 faces the white pawn.',
            text: ['The pawn on d5 holds a central square.', 'It controls c4 and e4, so White cannot easily put a pawn on either.'],
            visuals: { arrows: [['d7', 'd5', 'g']], squares: [['c4', 'y'], ['e4', 'y']] },
          }],
          done: ['Answer a central move with a central move.'],
        },
      ],
      takeaway: [
        'Put a pawn in the centre on your first move.',
        'Bring knights toward it so they control central squares.',
        'Challenge the opponent\'s central pawn with a second pawn.',
      ],
    },
    {
      id: 'develop',
      intro: [
        'Development means bringing your knights and bishops off their starting squares.',
        'Pieces at home do nothing, so bring a new one out with almost every move.',
        'Do not move the same piece twice in the opening unless you have a reason.',
      ],
      scenes: [
        {
          id: 'three-moves', role: 'lesson', title: 'A new piece every move', fen: after('e4 e5'),
          steps: [
            {
              move: 'Nf3', reply: 'Nc6',
              text: ['Bring out the knight on g1 first.', 'It attacks the pawn on e5 and gets out of the way of your pawns.'],
              visuals: { arrows: [['g1', 'f3', 'g']], squares: [['e5', 'r']] },
            },
            {
              move: 'Bc4', reply: 'Bc5',
              text: ['Now the bishop.', 'On c4 it aims at f7, which only the king defends.'],
              visuals: { arrows: [['f1', 'c4', 'g']], squares: [['f7', 'r']], note: 'Red: the square it aims at.' },
            },
            {
              move: 'Nc3', reply: 'Nf6',
              text: ['Bring out the second knight.', 'On c3 it covers d5 and e4, two central squares.'],
              visuals: { arrows: [['b1', 'c3', 'g']], squares: [['d5', 'y'], ['e4', 'y']], note: 'Yellow: central squares it covers.' },
            },
          ],
          done: ['Three moves, three pieces developed, and none of them moved twice.', 'Each piece now has a job.'],
        },
        {
          id: 'punish-f6', role: 'lesson', title: 'When the other side does not develop',
          fen: after('e4 e5 Nf3 f6'),
          steps: [
            {
              move: 'Nxe5', reply: 'fxe5', replyMargin: 300,
              text: [
                'Black played f6 instead of bringing out a piece.',
                'That pawn move weakened the diagonal to its own king.',
                'Take on e5. If the f-pawn takes back, the queen gets out with check.',
              ],
              visuals: { arrows: [['f3', 'e5', 'g']], squares: [['e8', 'r']], note: 'Red: the king on the weakened diagonal.' },
            },
            {
              move: 'Qh5+', reply: 'g6',
              text: ['The f-pawn has left f7, so the diagonal to the king is open.', 'The queen checks the king and attacks the pawn on e5.'],
              visuals: { arrows: [['d1', 'h5', 'g']], squares: [['e8', 'r'], ['e5', 'r']] },
            },
            {
              move: 'Qxe5+', reply: 'Qe7',
              text: ['Take the pawn, with check.', 'The queen now also attacks the rook on h8.'],
              visuals: { arrows: [['h5', 'e5', 'g']], squares: [['e8', 'r'], ['h8', 'r']] },
            },
            {
              move: 'Qxh8',
              text: ['The queen takes the rook.'],
              visuals: { arrows: [['e5', 'h8', 'g']] },
            },
          ],
          done: ['You gave a knight and won two pawns and a rook.', 'Black spent a move on a pawn instead of a piece, and the king paid for it.'],
        },
      ],
      takeaway: [
        'Bring a new piece into the game with almost every move.',
        'Do not move the same piece twice without a reason.',
        'If your opponent does not develop, look for a way to punish it.',
      ],
    },
    {
      id: 'castle',
      intro: [
        'Castling does two jobs in one move: it puts your king in a safer place and brings a rook toward the middle.',
        'A king that stays in the centre can be attacked by pieces on open files.',
        'Most players castle within the first ten moves.',
      ],
      scenes: [
        {
          id: 'castle-short', role: 'lesson', title: 'Get the king safe',
          fen: after('e4 e5 Nf3 Nc6 Bc4 Bc5'),
          steps: [
            {
              move: 'c3', reply: 'Nf6',
              text: ['Prepare to build a centre.', 'The pawn on c3 supports a later d4.'],
              visuals: { arrows: [['c2', 'c3', 'g']], squares: [['d4', 'y']], note: 'Yellow: the square it supports.' },
            },
            {
              move: 'd3', reply: 'd6',
              text: ['Protect the pawn on e4 and open the way for your other bishop.'],
              visuals: { arrows: [['d2', 'd3', 'g']], squares: [['e4', 'b'], ['c1', 'y']], note: 'Blue: the pawn it protects.' },
            },
            {
              move: 'O-O', reply: 'O-O',
              text: [
                'Now castle.',
                'The king goes to g1, behind the pawns on f2, g2 and h2.',
                'The rook comes to f1, closer to the middle.',
              ],
              visuals: { arrows: [['e1', 'g1', 'g'], ['h1', 'f1', 'g']] },
            },
          ],
          done: ['Your king is safe, and your rook is ready to join the game.', 'Castle once your knights and bishops are out.'],
        },
        {
          id: 'punish-king-in-centre', role: 'lesson', title: 'A king left in the centre',
          fen: after('e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6'),
          steps: [
            {
              move: 'Nxe5', reply: 'Bxd1', replyMargin: 1000000,
              text: [
                'Black has not castled, and its king is still on e8.',
                'Take the pawn on e5. That leaves your queen attacked by the bishop on g4.',
                'Let Black take it.',
              ],
              visuals: { arrows: [['f3', 'e5', 'g']], squares: [['d1', 'y'], ['e8', 'r']], note: 'Yellow: your queen, offered. Red: the king in the centre.' },
            },
            {
              move: 'Bxf7+', reply: 'Ke7',
              text: ['Black took the queen.', 'Now the bishop takes f7 with check.', 'The king has only one square, on e7.'],
              visuals: { arrows: [['c4', 'f7', 'g']], squares: [['e8', 'r']] },
            },
            {
              move: 'Nd5#',
              text: ['The knight jumps to d5, and that is checkmate.'],
              visuals: { arrows: [['c3', 'd5', 'g']], squares: [['e7', 'r']] },
            },
          ],
          done: ['Checkmate, and you gave up your queen to get it.', 'Black never castled, so the king had nowhere safe to go.'],
        },
      ],
      takeaway: [
        'Castle early, once a knight and a bishop are out.',
        'A king in the centre can be attacked by everything you have.',
        'When your opponent has not castled, look for checks.',
      ],
    },
    {
      id: 'queen',
      intro: [
        'The queen is your strongest piece, so it is the one you least want to lose.',
        'If it comes out early, your opponent can attack it with minor pieces and gain time.',
        'An early queen can also make real threats, so know how to answer them.',
      ],
      scenes: [
        {
          id: 'scholars-trap', role: 'experiment', title: 'An early queen makes threats',
          fen: after('e4 e5 Qh5 Nc6 Bc4'),
          steps: [{
            move: 'Nf6', flawed: true, reply: 'Qxf7#',
            text: [
              'White has brought the queen out on move two.',
              'Your knight can attack it from f6, so try that.',
            ],
            after: [
              'The queen takes f7 with checkmate.',
              'The queen and the bishop on c4 both attack f7, and only your king defends it.',
              'Before you attack the queen, check what it is threatening.',
            ],
            visuals: { arrows: [['g8', 'f6', 'g']], squares: [['f7', 'r']], note: 'Red: the square both pieces attack.' },
          }],
        },
        {
          id: 'answer-the-queen', role: 'lesson', title: 'Answer it with developing moves',
          fen: after('e4 e5 Qh5 Nc6 Bc4'),
          steps: [
            {
              move: 'g6', reply: 'Qf3',
              text: [
                'Now stop the threat first.',
                'A pawn on g6 blocks the queen\'s diagonal to f7 and attacks the queen.',
              ],
              visuals: { arrows: [['g7', 'g6', 'g']], squares: [['f7', 'b'], ['h5', 'r']], note: 'Blue: the square it protects. Red: the queen it attacks.' },
              refute: {
                'Nf6': {
                  text: ['That is the move you just tried.', 'The queen takes f7 with checkmate.', 'Block the diagonal first.'],
                  reply: 'Qxf7#',
                },
              },
            },
            {
              move: 'Nf6',
              text: ['Now the knight can come out.', 'It blocks the f-file, so the queen no longer hits f7, and it attacks the pawn on e4.'],
              visuals: { arrows: [['g8', 'f6', 'g']], squares: [['e4', 'r']] },
            },
          ],
          done: ['White\'s queen moved twice, and you developed a knight while it kept moving.', 'Answer early queen threats, then keep developing.'],
        },
        {
          id: 'queen-chased', role: 'lesson', title: 'The queen that has to run',
          fen: after('e4 d5'),
          steps: [
            {
              move: 'exd5', reply: 'Qxd5',
              text: ['Take the pawn on d5.', 'If Black takes back with the queen, it comes out on move two.'],
              visuals: { arrows: [['e4', 'd5', 'g']] },
            },
            {
              move: 'Nc3', reply: 'Qa5',
              text: ['Develop a knight and attack the queen at the same time.', 'The queen has to move, and you did not lose a tempo.'],
              visuals: { arrows: [['b1', 'c3', 'g']], squares: [['d5', 'r']], note: 'Red: the queen it attacks.' },
            },
            {
              move: 'd4', reply: 'Nf6',
              text: ['Build the centre, and open the way for your bishop on c1.'],
              visuals: { arrows: [['d2', 'd4', 'g']], squares: [['c1', 'y']], note: 'Yellow: the bishop it frees.' },
            },
            {
              move: 'Nf3',
              text: ['Bring out the other knight.'],
              visuals: { arrows: [['g1', 'f3', 'g']] },
            },
          ],
          done: ['You have developed a knight, a pawn and another knight, and Black\'s queen has moved twice.', 'That lead in development is why players keep the queen at home early.'],
        },
      ],
      takeaway: [
        'Keep the queen at home until your minor pieces are out.',
        'If your opponent brings theirs out, develop with moves that attack it.',
        'Before you attack a queen, check what it is threatening.',
      ],
    },
    {
      id: 'one-piece-once',
      intro: [
        'In the opening, each move should bring something new into the game.',
        'If you move the same piece twice, your opponent uses that move to develop another.',
        'You can see the cost when you look at the pieces each side has out.',
      ],
      scenes: [
        {
          id: 'queen-twice', role: 'lesson', title: 'Count the pieces',
          fen: after('e4 e5 Qh5'),
          steps: [
            {
              move: 'Nc6', slack: 100, reply: 'Bc4',
              text: [
                'White has brought the queen out early.',
                'Develop a knight, and make sure it protects the pawn on e5, which the queen attacks.',
              ],
              visuals: { arrows: [['b8', 'c6', 'g']], squares: [['e5', 'b']], note: 'Blue: the pawn the knight now protects.' },
            },
            {
              move: 'g6', slack: 100, reply: 'Qf3',
              text: [
                'The queen and the bishop both aim at f7.',
                'A pawn on g6 attacks the queen, so White has to spend a second move on it.',
              ],
              visuals: { arrows: [['g7', 'g6', 'g']], squares: [['h5', 'r']], note: 'Red: the queen you are attacking.' },
            },
            {
              move: 'Nf6', slack: 100,
              text: [
                'Now count the pieces.',
                'White has moved the queen twice and has one bishop out.',
                'You have two knights out, and you are ahead in development.',
              ],
              visuals: { arrows: [['g8', 'f6', 'g']], squares: [['f3', 'y']], note: 'Yellow: the queen that has moved twice.' },
            },
          ],
          done: ['Each time White moved the queen, you developed a piece.', 'That is how wasted moves are paid for.'],
        },
        {
          id: 'new-piece', role: 'test', title: 'Bring a new piece',
          ask: ['White to move.', 'Do not move a piece that has already moved.', 'Bring a new one into the game.'],
          fen: after('e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6'),
          steps: [{
            move: 'O-O', slack: 80, hint: 'Your king is still in the middle.',
            text: ['Castling brings the king to safety and a rook toward the middle.', 'Nbd2 would also bring a new piece out. Both are better than moving the bishop again.'],
            visuals: { arrows: [['e1', 'g1', 'g'], ['h1', 'f1', 'g']] },
          }],
          done: ['Ask: has this piece moved already? If so, there needs to be a good reason.'],
        },
      ],
      takeaway: [
        'Bring a new piece into the game with almost every move.',
        'If you move the same piece twice, your opponent develops another.',
        'Count the pieces each side has out.',
      ],
    },
    {
      id: 'rooks-join-in',
      intro: [
        'The rooks are the last pieces to join in, because they need open files.',
        'Once your knights and bishops are out and your king is safe, find the file where the rooks can work.',
        'A file with no pawns on it, or a pawn trade that is about to open one, is the target.',
      ],
      scenes: [
        {
          id: 'connect', role: 'lesson', title: 'Connect your rooks',
          fen: after('d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7'),
          steps: [
            {
              move: 'Bd3', slack: 100, reply: 'c6',
              text: ['Finish developing.', 'The last minor piece comes out, so your queen and bishops are no longer in the way.'],
              visuals: { arrows: [['f1', 'd3', 'g']], squares: [['d1', 'y'], ['f1', 'y']], note: 'Yellow: the rooks\' neighbours, now clearing.' },
            },
            {
              move: 'O-O', slack: 100, reply: 'Re8',
              text: ['Castle.', 'With the king on g1 and every piece between the rooks gone, the rooks now protect each other.', 'This is called connecting the rooks.'],
              visuals: { arrows: [['e1', 'g1', 'g'], ['h1', 'f1', 'g']] },
            },
            {
              move: 'Rc1', slack: 100,
              text: ['Now the rook looks for a file.', 'The c-file is where the pawns will trade, so put the rook there.'],
              visuals: { arrows: [['a1', 'c1', 'g']], squares: [['c4', 'y'], ['c6', 'y']], note: 'Yellow: the pawns that will trade.' },
            },
          ],
          done: ['Your king is safe, the rooks are connected, and one already has a file.', 'That is what a good opening looks like.'],
        },
        {
          id: 'open-file', role: 'test', title: 'Find the open file',
          ask: ['White to move.', 'The e-file has no pawns on it.', 'Put a rook there.'],
          fen: after('d4 d5 c4 dxc4 e3 e5 Bxc4 exd4 exd4 Nf6 Nc3 Be7 Nf3 O-O O-O Nc6'),
          steps: [{
            move: 'Re1', slack: 80, hint: 'Look for the file with no pawns.',
            text: ['The rook goes to the open e-file.', 'It attacks the bishop on e7, and nothing can block it.'],
            visuals: { arrows: [['f1', 'e1', 'g']], squares: [['e7', 'r']], note: 'Red: the piece it attacks.' },
          }],
          done: ['Put a rook on a file with no pawns, and it will attack what stands there.'],
        },
      ],
      takeaway: [
        'Rooks come last, after your pieces are out and your king is safe.',
        'Connect them by castling and clearing the back rank.',
        'Put a rook on an open file, or one that is about to open.',
      ],
    },
  ],
};
