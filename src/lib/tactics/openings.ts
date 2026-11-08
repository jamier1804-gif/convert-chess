// Opening basics: how to start a game, then eight openings by their idea.
// Reading lessons carry a board position built from a real line of moves
// (checked legal in openings.test.ts); puzzle lessons draw on the same Lichess
// puzzle pools as Tactics (see scripts/tactics/pools.mjs), where each puzzle is
// from the opening phase and confirmed to be a pattern we teach.
import { buildCourses, type RawCourse } from './catalog';

const RAW: RawCourse[] = [
  {
    id: 'opening-principles',
    title: 'Opening principles',
    description: 'Four ideas that make your first ten moves work.',
    lessons: [
      {
        id: 'centre', title: 'Fight for the centre', pool: null, ask: '',
        summary: 'Pawns and pieces aimed at d4, e4, d5 and e5 give you room.',
        learn: [
          'The four central squares are d4, e4, d5 and e5.',
          'A pawn or piece that controls them also controls more of the board, so your other pieces have more room.',
          'That is why most openings begin with 1.e4 or 1.d4.',
          'You do not have to stand in the centre. You can also attack it from the side.',
        ],
        board: { line: 'e4 e5 Nf3 Nc6 d4', caption: 'White has two pawns in the middle and a knight aimed at it.' },
      },
      {
        id: 'develop', title: 'Develop your pieces', pool: null, ask: '',
        summary: 'Bring a new piece into the game with every move.',
        learn: [
          'Development means moving your knights and bishops off their starting squares so they can do something.',
          'Try to bring a new piece into the game with almost every move.',
          'Moving the same piece twice, or making edge pawn moves, usually loses time.',
          'Knights usually go toward the centre, and bishops to open diagonals.',
        ],
        board: { line: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6', caption: 'Both sides have brought out two minor pieces.' },
      },
      {
        id: 'castle', title: 'Castle early', pool: null, ask: '',
        summary: 'Tuck the king away and bring a rook into play.',
        learn: [
          'Castling does two jobs at once. It tucks your king away and brings a rook into the game.',
          'A king left in the middle can be attacked as the position opens.',
          'Aim to castle within your first ten moves, usually on the kingside.',
          'Castle once your knights and bishops are out, so you do not lose a move.',
        ],
        board: { line: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 O-O d6', caption: 'White has castled: the king is safe and the rook is ready.' },
      },
      {
        id: 'queen', title: 'Keep your queen at home', pool: null, ask: '',
        summary: 'An early queen is a target, and every attack on it costs you time.',
        learn: [
          'The queen is your strongest piece, so it is also the one you least want attacked.',
          'If it comes out early, your opponent can develop with tempo by attacking it, and you lose time.',
          'Bring the queen out once your knights and bishops are developed.',
        ],
        board: { line: 'e4 d5 exd5 Qxd5 Nc3', caption: 'The queen came out early, and a developing move attacks it.' },
      },
    ],
  },
  {
    id: 'opening-tactics',
    title: 'Opening tactics',
    description: 'Win material, or the game, in the first few moves.',
    lessons: [
      {
        id: 'attack-f7', title: 'Attack f7 and f2', pool: 'opening-f7',
        summary: 'The pawn beside the king is guarded only by the king.',
        learn: [
          'At the start of the game, the pawn on f7 is guarded only by Black\'s king, and f2 only by White\'s.',
          'A bishop on c4 or a queen on h5 or f3 aims straight at it.',
          'A capture there often comes with check, so the king has to answer.',
          'Look for a piece that can take on f7 or f2.',
        ],
        ask: 'Find the move that takes on f7 or f2.',
        board: { line: 'e4 e5 Nf3 Nc6 Bc4', caption: 'The bishop already aims at f7.' },
      },
      {
        id: 'quick-mates', title: 'Quick checkmates', pool: 'opening-mate',
        summary: 'Slow opening play can lose in a few moves.',
        learn: [
          'Careless opening play can lose the game in a few moves.',
          'A queen and a bishop working together can give mate before the defender has developed.',
          'Before every move, check the other king first: is there a mating move?',
        ],
        ask: 'Find the checkmate.',
      },
      {
        id: 'win-material-early', title: 'Win material early', pool: 'opening-material',
        summary: 'Forks, pins and discovered attacks all appear in the first ten moves.',
        learn: [
          'Many opening mistakes leave a piece loose or lined up.',
          'Forks, pins and discovered attacks all appear in the first ten moves.',
          'Check every capture and every check before you make your move.',
        ],
        ask: 'Find the move that wins material.',
      },
    ],
  },
  {
    id: 'openings-in-action',
    title: 'Openings in action',
    description: 'Eight openings: the moves, the idea behind them, and the tactics that come out of them.',
    lessons: [
      {
        id: 'italian', title: 'Italian Game', pool: 'open-italian',
        summary: 'The bishop eyes f7 and White builds the centre.',
        learn: [
          'The Italian Game starts 1.e4 e5 2.Nf3 Nc6 3.Bc4.',
          'The bishop eyes f7, the square next to Black\'s king.',
          'White usually plays c3 and d4 to build a strong centre, and castles.',
          'Black can develop a bishop to c5 or a knight to f6 to fight back.',
          'Watch for tactics on f7 and in the centre.',
        ],
        ask: 'Find the tactic.',
        board: { line: 'e4 e5 Nf3 Nc6 Bc4', caption: 'The Italian Game.' },
      },
      {
        id: 'ruy-lopez', title: 'Ruy Lopez', pool: 'open-ruy-lopez',
        summary: 'A slow squeeze on the knight that guards e5.',
        learn: [
          'The Ruy Lopez starts 1.e4 e5 2.Nf3 Nc6 3.Bb5.',
          'The bishop attacks the knight that defends Black\'s e5 pawn.',
          'It is not a direct threat, so the fight is slow and strategic.',
          'White usually castles, then plays c3 and d4.',
          'Black often plays a6 to ask the bishop where it is going.',
        ],
        ask: 'Find the tactic.',
        board: { line: 'e4 e5 Nf3 Nc6 Bb5', caption: 'The Ruy Lopez.' },
      },
      {
        id: 'scotch', title: 'Scotch Game', pool: 'open-scotch',
        summary: 'White opens the centre at once.',
        learn: [
          'The Scotch Game starts 1.e4 e5 2.Nf3 Nc6 3.d4.',
          'White opens the centre at once. After 3...exd4 4.Nxd4 White\'s pieces are active.',
          'Open positions mean tactics come early.',
          'Look for forks and pins as the pieces come out.',
        ],
        ask: 'Find the tactic.',
        board: { line: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4', caption: 'The Scotch Game.' },
      },
      {
        id: 'sicilian', title: 'Sicilian Defence', pool: 'open-sicilian',
        summary: 'Black fights for the centre from the side.',
        learn: [
          'The Sicilian Defence starts 1.e4 c5.',
          'Black fights for the centre from the side, with a pawn on the c-file.',
          'The positions are unbalanced, so both players have chances to attack.',
          'It is one of the most played replies to 1.e4.',
        ],
        ask: 'Find the tactic.',
        board: { line: 'e4 c5', caption: 'The Sicilian Defence.' },
      },
      {
        id: 'french', title: 'French Defence', pool: 'open-french',
        summary: 'A solid pawn chain, at the cost of some space.',
        learn: [
          'The French Defence starts 1.e4 e6 2.d4 d5.',
          'Black builds a solid pawn chain and accepts a little less space.',
          'Black\'s light-squared bishop can get shut in behind its own pawns.',
          'Black usually attacks White\'s centre with c5, and White often pushes e5 to gain space.',
        ],
        ask: 'Find the tactic.',
        board: { line: 'e4 e6 d4 d5', caption: 'The French Defence.' },
      },
      {
        id: 'caro-kann', title: 'Caro-Kann Defence', pool: 'open-caro-kann',
        summary: 'Like the French, but the bishop gets out first.',
        learn: [
          'The Caro-Kann starts 1.e4 c6 2.d4 d5.',
          'It is like the French, but Black can bring the light-squared bishop out before playing e6.',
          'A common plan is Bf5 first, then e6.',
          'The structure is sturdy, with few weaknesses.',
        ],
        ask: 'Find the tactic.',
        board: { line: 'e4 c6 d4 d5', caption: 'The Caro-Kann Defence.' },
      },
      {
        id: 'scandinavian', title: 'Scandinavian Defence', pool: 'open-scandinavian',
        summary: 'Black challenges the centre at once, with the queen out early.',
        learn: [
          'The Scandinavian starts 1.e4 d5 2.exd5 Qxd5 3.Nc3.',
          'Black challenges the centre at once.',
          'The queen comes out early, and White gains time by attacking it with Nc3.',
          'Black keeps the queen safe, usually on a5, d6 or d8, and develops quickly.',
          'Watch for loose pieces and tricks around the queen.',
        ],
        ask: 'Find the tactic.',
        board: { line: 'e4 d5 exd5 Qxd5 Nc3', caption: 'The Scandinavian Defence.' },
      },
      {
        id: 'queens-gambit-declined', title: 'Queen\'s Gambit Declined', pool: 'open-qgd',
        summary: 'White offers a pawn; Black declines and keeps a solid centre.',
        learn: [
          'The Queen\'s Gambit Declined starts 1.d4 d5 2.c4 e6.',
          'White offers a pawn to pull Black\'s d-pawn away from the centre.',
          'Black declines with e6 and keeps a solid centre.',
          'White develops with Nc3, Nf3 and Bg5, pinning the knight on f6 to the queen.',
          'As in the French, Black\'s light-squared bishop can be shut in.',
        ],
        ask: 'Find the tactic.',
        board: { line: 'd4 d5 c4 e6', caption: 'The Queen\'s Gambit Declined.' },
      },
    ],
  },
];

export const OPENINGS_COURSES = buildCourses('openings', RAW);

/** Courses on the roadmap, shown as coming soon until they are built. */
export const PLANNED_OPENINGS_COURSES = [
  { id: 'more-openings', title: 'More openings' },
  { id: 'gambits', title: 'Meeting gambits' },
];
