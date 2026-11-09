// Eight openings, each played through by the learner with the idea behind every move.
// See forks.mjs for the format. Replies are the engine's own choices at each point, so the lines are sound,
// but they are one path through each opening, not a repertoire.
import { Chess } from 'chess.js';

const START = new Chess().fen();
const after = (line) => { const g = new Chess(); for (const san of line.split(/\s+/)) g.move(san); return g.fen(); };

export default {
  course: 'openings-in-action',
  lessons: [
    {
      id: 'italian',
      intro: [
        'The Italian Game starts 1.e4 e5 2.Nf3 Nc6 3.Bc4.',
        'White develops quickly and aims the bishop at f7.',
        'The calm version, with c3 and d3, builds a centre slowly and castles early.',
      ],
      scenes: [{
        id: 'italian-line', role: 'lesson', title: 'The Italian, move by move', fen: START,
        steps: [
          { move: 'e4', reply: 'e5', text: ['Take space in the centre.', 'The pawn on e4 controls d5 and f5.'], visuals: { arrows: [['e2', 'e4', 'g']], squares: [['d5', 'y'], ['f5', 'y']] } },
          { move: 'Nf3', reply: 'Nc6', text: ['Develop the knight, and attack the pawn on e5.'], visuals: { arrows: [['g1', 'f3', 'g']], squares: [['e5', 'r']] } },
          { move: 'Bc4', reply: 'Bc5', text: ['The Italian bishop.', 'It aims at f7, the weakest square in Black\'s camp.'], visuals: { arrows: [['f1', 'c4', 'g']], squares: [['f7', 'r']] } },
          { move: 'c3', reply: 'Nf6', text: ['Prepare d4.', 'If you can build a pawn centre on d4 and e4, your pieces get room.'], visuals: { arrows: [['c2', 'c3', 'g']], squares: [['d4', 'y']] } },
          { move: 'd3', reply: 'd6', text: ['A quiet move that protects e4 and frees the bishop on c1.'], visuals: { arrows: [['d2', 'd3', 'g']], squares: [['e4', 'b'], ['c1', 'y']] } },
          { move: 'O-O', text: ['Castle.', 'The king is safe, and the rook is ready for the centre.'], visuals: { arrows: [['e1', 'g1', 'g'], ['h1', 'f1', 'g']] } },
        ],
        done: ['White has developed three pieces, castled, and kept a pawn on e4.', 'The plan from here is to play d4 when it is ready, or to bring the knight round to f5.'],
      }],
      takeaway: ['Develop quickly, aim the bishop at f7, and castle.', 'The calm c3 and d3 plan avoids early tactics.'],
    },
    {
      id: 'ruy-lopez',
      intro: [
        'The Ruy Lopez starts 1.e4 e5 2.Nf3 Nc6 3.Bb5.',
        'The bishop attacks the knight that defends the pawn on e5.',
        'It is one of the oldest and most played openings, because White keeps a small, lasting pull.',
      ],
      scenes: [{
        id: 'ruy-lopez-line', role: 'lesson', title: 'The Ruy Lopez, move by move', fen: START,
        steps: [
          { move: 'e4', reply: 'e5', text: ['Take the centre.'], visuals: { arrows: [['e2', 'e4', 'g']] } },
          { move: 'Nf3', reply: 'Nc6', text: ['Develop, and attack e5.'], visuals: { arrows: [['g1', 'f3', 'g']], squares: [['e5', 'r']] } },
          { move: 'Bb5', reply: 'a6', text: ['The Ruy Lopez bishop.', 'It attacks the knight on c6, which defends the pawn on e5.'], visuals: { arrows: [['f1', 'b5', 'g']], squares: [['c6', 'r'], ['e5', 'y']], note: 'Red: the knight. Yellow: the pawn it defends.' } },
          { move: 'Ba4', reply: 'Nf6', text: ['Keep the bishop on the diagonal.', 'Black\'s a-pawn asked the question, and the bishop answers by retreating.'], visuals: { arrows: [['b5', 'a4', 'g']] } },
          { move: 'O-O', reply: 'Be7', text: ['Castle before anything else happens.'], visuals: { arrows: [['e1', 'g1', 'g'], ['h1', 'f1', 'g']] } },
          { move: 'Re1', reply: 'b5', text: ['Put the rook behind the pawn on e4, to protect it.'], visuals: { arrows: [['f1', 'e1', 'g']], squares: [['e4', 'b']] } },
          { move: 'Bb3', reply: 'd6', text: ['The bishop retreats again, to a square where the b5 pawn cannot hit it.', 'It still aims at f7.'], visuals: { arrows: [['a4', 'b3', 'g']], squares: [['f7', 'r']] } },
          { move: 'c3', text: ['Prepare d4.', 'The pawn also gives the bishop on b3 a safe square later, behind it.'], visuals: { arrows: [['c2', 'c3', 'g']], squares: [['d4', 'y']] } },
        ],
        done: ['White is castled and has a solid centre, and plans d4 next.', 'Black has more space on the queenside, and White has a small lead in development.'],
      }],
      takeaway: ['Attack the defender of e5, castle, protect e4 and prepare d4.', 'The bishop can retreat, because it stays on the diagonal.'],
    },
    {
      id: 'scotch',
      intro: [
        'The Scotch Game starts 1.e4 e5 2.Nf3 Nc6 3.d4.',
        'White opens the centre at once, instead of building up slowly.',
        'The open lines give both sides active pieces, so it suits players who like clear positions.',
      ],
      scenes: [{
        id: 'scotch-line', role: 'lesson', title: 'The Scotch, move by move', fen: START,
        steps: [
          { move: 'e4', reply: 'e5', text: ['Take the centre.'], visuals: { arrows: [['e2', 'e4', 'g']] } },
          { move: 'Nf3', reply: 'Nc6', text: ['Develop, and attack e5.'], visuals: { arrows: [['g1', 'f3', 'g']], squares: [['e5', 'r']] } },
          { move: 'd4', reply: 'exd4', text: ['Strike at once.', 'The pawn on d4 attacks e5, and Black has to decide what to do about it.'], visuals: { arrows: [['d2', 'd4', 'g']], squares: [['e5', 'r']] } },
          { move: 'Nxd4', reply: 'Bc5', text: ['Take back with the knight.', 'It is now in the centre, and the position is open.'], visuals: { arrows: [['f3', 'd4', 'g']] } },
          { move: 'Be3', reply: 'Qf6', text: ['Develop with a purpose: the bishop protects the knight on d4.'], visuals: { arrows: [['c1', 'e3', 'g']], squares: [['d4', 'b']] } },
          { move: 'c3', reply: 'Nge7', text: ['Support the knight again, and prepare Bc4.'], visuals: { arrows: [['c2', 'c3', 'g']], squares: [['d4', 'b']] } },
          { move: 'Bc4', text: ['The bishop comes out to its best square, aimed at f7.'], visuals: { arrows: [['f1', 'c4', 'g']], squares: [['f7', 'r']] } },
        ],
        done: ['White has all of its minor pieces developed or nearly so, with a knight in the centre.', 'The Scotch trades the tension in the centre early, so the middlegame is open.'],
      }],
      takeaway: ['Open the centre early with d4.', 'Keep the knight on d4 protected, and develop quickly.'],
    },
    {
      id: 'sicilian',
      intro: [
        'The Sicilian Defence is Black\'s sharpest answer to 1.e4: 1...c5.',
        'Black does not copy White\'s central pawn. Instead it attacks the centre from the side.',
        'The pawn structure becomes unbalanced, so both sides play for a win.',
      ],
      scenes: [{
        id: 'sicilian-line', role: 'lesson', title: 'The Sicilian, move by move', fen: after('e4'),
        steps: [
          { move: 'c5', reply: 'Nf3', text: ['Attack the centre from the side.', 'The pawn on c5 controls d4, the square White most wants.'], visuals: { arrows: [['c7', 'c5', 'g']], squares: [['d4', 'y']] } },
          { move: 'd6', reply: 'd4', text: ['The pawn controls e5 and c5, and it opens the diagonal for the bishop on c8.'], visuals: { arrows: [['d7', 'd6', 'g']], squares: [['e5', 'y']] } },
          { move: 'cxd4', reply: 'Nxd4', text: ['Trade a wing pawn for White\'s centre pawn.', 'This is the point of the Sicilian: Black gets a central pawn majority later.'], visuals: { arrows: [['c5', 'd4', 'g']] } },
          { move: 'Nf6', reply: 'Nc3', text: ['Develop, and attack the pawn on e4.'], visuals: { arrows: [['g8', 'f6', 'g']], squares: [['e4', 'r']] } },
          { move: 'a6', text: ['A useful waiting move.', 'It stops a white knight or bishop from coming to b5.'], visuals: { arrows: [['a7', 'a6', 'g']], squares: [['b5', 'y']] } },
        ],
        done: ['This is the start of the Najdorf Sicilian.', 'Black has traded a wing pawn for a centre pawn, and plans to castle and play ...e5 or ...e6.'],
      }],
      takeaway: ['Meet 1.e4 with c5 to fight for d4 from the side.', 'Trade the c-pawn for White\'s d-pawn, and develop.'],
    },
    {
      id: 'french',
      intro: [
        'The French Defence is 1.e4 e6 2.d4 d5.',
        'Black builds a solid pawn chain and challenges White\'s centre.',
        'The cost is that Black\'s light-squared bishop is shut in behind its own pawns.',
      ],
      scenes: [{
        id: 'french-line', role: 'lesson', title: 'The French, move by move', fen: after('e4'),
        steps: [
          { move: 'e6', reply: 'd4', text: ['Prepare d5.', 'The pawn on e6 will support it.'], visuals: { arrows: [['e7', 'e6', 'g']], squares: [['d5', 'y']] } },
          { move: 'd5', reply: 'Nc3', text: ['Challenge the pawn on e4.', 'Now both sides have a pawn in the centre.'], visuals: { arrows: [['d7', 'd5', 'g']], squares: [['e4', 'r']] } },
          { move: 'Nf6', reply: 'Bg5', text: ['Develop, and attack the pawn on e4 again.'], visuals: { arrows: [['g8', 'f6', 'g']], squares: [['e4', 'r']] } },
          { move: 'Be7', text: ['Break the pin on the knight and prepare to castle.'], visuals: { arrows: [['f8', 'e7', 'g']], squares: [['f6', 'b']] } },
        ],
        done: ['Black has a solid pawn chain on d5 and e6, and its pieces are developing.', 'The usual plan is to attack White\'s centre with ...c5.'],
      }],
      takeaway: ['Build the d5 and e6 pawns, and challenge e4.', 'Plan to free the bishop on c8, or attack d4 with c5.'],
    },
    {
      id: 'caro-kann',
      intro: [
        'The Caro-Kann Defence is 1.e4 c6 2.d4 d5.',
        'It is like the French, but the c6 pawn supports d5 without blocking the bishop on c8.',
        'Black develops the bishop outside the pawn chain first.',
      ],
      scenes: [{
        id: 'caro-kann-line', role: 'lesson', title: 'The Caro-Kann, move by move', fen: after('e4'),
        steps: [
          { move: 'c6', reply: 'd4', text: ['Prepare d5.', 'The pawn on c6 will support it.'], visuals: { arrows: [['c7', 'c6', 'g']], squares: [['d5', 'y']] } },
          { move: 'd5', reply: 'Nc3', text: ['Challenge the pawn on e4.'], visuals: { arrows: [['d7', 'd5', 'g']], squares: [['e4', 'r']] } },
          { move: 'dxe4', reply: 'Nxe4', text: ['Take the pawn, and open the diagonal for the bishop.'], visuals: { arrows: [['d5', 'e4', 'g']] } },
          { move: 'Bf5', reply: 'Ng3', text: ['The point of the Caro-Kann: the bishop comes out before ...e6 closes it in.', 'It also attacks the knight on e4.'], visuals: { arrows: [['c8', 'f5', 'g']], squares: [['e4', 'r']] } },
          { move: 'Bg6', text: ['The bishop retreats, but it keeps its diagonal and avoids being traded.'], visuals: { arrows: [['f5', 'g6', 'g']] } },
        ],
        done: ['Black has a solid pawn on c6 and a bishop outside the chain.', 'The plan is to play ...e6, develop, and castle.'],
      }],
      takeaway: ['Support d5 with the c-pawn, so the bishop is not shut in.', 'Develop the bishop before you play e6.'],
    },
    {
      id: 'scandinavian',
      intro: [
        'The Scandinavian Defence is 1.e4 d5.',
        'Black challenges the centre at once, and accepts that the queen will come out early.',
        'The queen recaptures on d5, and White gets a lead in development.',
      ],
      scenes: [{
        id: 'scandinavian-line', role: 'lesson', title: 'The Scandinavian, move by move', fen: after('e4'),
        steps: [
          { move: 'd5', slack: 60, reply: 'exd5', text: ['Challenge the pawn at once.'], visuals: { arrows: [['d7', 'd5', 'g']], squares: [['e4', 'r']] } },
          { move: 'Qxd5', reply: 'Nc3', text: ['Take back with the queen.', 'It is the only piece that can, but it will be chased.'], visuals: { arrows: [['d8', 'd5', 'g']] } },
          { move: 'Qa5', reply: 'd4', text: ['The queen steps out of the attack.', 'On a5 the knight on c3 cannot attack it again.'], visuals: { arrows: [['d5', 'a5', 'g']], squares: [['c3', 'r']] } },
          { move: 'Nf6', reply: 'Nf3', text: ['Develop a knight toward the centre.'], visuals: { arrows: [['g8', 'f6', 'g']] } },
          { move: 'c6', text: ['Make room for the queen on c7, and prepare ...Bf5.'], visuals: { arrows: [['c7', 'c6', 'g']] } },
        ],
        done: ['Black has a solid position, though White has a small lead in development.', 'The plan is to bring the bishop to f5 and castle.'],
      }],
      takeaway: ['Challenge e4 with d5, and take back with the queen.', 'Develop quickly, because White gained time attacking the queen.'],
    },
    {
      id: 'queens-gambit-declined',
      intro: [
        'The Queen\'s Gambit is 1.d4 d5 2.c4.',
        'White offers a pawn on c4, but if Black takes it, White can win it back.',
        'In the Queen\'s Gambit Declined, Black simply protects d5 with 2...e6 and keeps a solid centre.',
      ],
      scenes: [{
        id: 'qgd-line', role: 'lesson', title: 'The Queen\'s Gambit Declined', fen: after('d4'),
        steps: [
          { move: 'd5', reply: 'c4', text: ['Meet d4 with d5.', 'Black takes its own share of the centre.'], visuals: { arrows: [['d7', 'd5', 'g']] } },
          { move: 'e6', reply: 'Nc3', text: ['Decline the pawn and protect d5.', 'The pawn on e6 also opens the bishop on f8.'], visuals: { arrows: [['e7', 'e6', 'g']], squares: [['d5', 'b'], ['f8', 'y']] } },
          { move: 'Nf6', reply: 'Bg5', text: ['Develop, and attack the centre.'], visuals: { arrows: [['g8', 'f6', 'g']] } },
          { move: 'Be7', reply: 'e3', text: ['Break the pin and get ready to castle.'], visuals: { arrows: [['f8', 'e7', 'g']], squares: [['f6', 'b']] } },
          { move: 'O-O', text: ['Castle.', 'Black\'s king is safe, and the position is solid.'], visuals: { arrows: [['e8', 'g8', 'g'], ['h8', 'f8', 'g']] } },
        ],
        done: ['Black has a solid centre and has castled.', 'The plan is to play ...c5 or ...b6 and develop the last pieces.'],
      }],
      takeaway: ['Protect d5 with e6, and develop the kingside.', 'Break the pin with Be7 and castle.'],
    },
  ],
};
