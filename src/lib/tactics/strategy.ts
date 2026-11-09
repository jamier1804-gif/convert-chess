// Strategy: how to judge a position and what to do about it. Nothing here is
// an opinion about "the best plan". Each lesson teaches a feature a position
// either has or does not (src/lib/strategy/detect.ts), so the learner practises
// spotting it in real positions, and the quiet-move puzzles are engine-checked
// best moves where that feature is the idea. The boards are positions the
// checkers confirm (strategy/detect.test.ts runs these same FENs).
import { buildCourses, type RawCourse } from './catalog';

const RAW: RawCourse[] = [
  {
    id: 'pawn-structure',
    title: 'Pawn structure',
    description: 'Pawns decide how a position plays. Learn to read them.',
    lessons: [
      {
        id: 'isolated-pawns', title: 'Isolated pawns', pool: null, spot: 'spot-isolated', ask: 'Click the square.',
        summary: 'A pawn with no friends beside it.',
        learn: [
          'An isolated pawn has no friendly pawns on the files beside it.',
          'No friendly pawn on an adjacent file can protect it, so it may need support from a piece.',
          'The square in front can become a useful blockading square for an enemy piece.',
          'Isolated pawns are not always bad. They give space and open lines for an attack.',
        ],
        board: { fen: '4k3/pp3ppp/8/8/3P4/8/PP3PPP/4K3 w - - 0 1', caption: 'White\'s pawn on d4 is isolated: there are no White pawns on the c- or e-file.', highlights: ['d4'] },
      },
      {
        id: 'doubled-pawns', title: 'Doubled pawns', pool: null, spot: 'spot-doubled', ask: 'Click the square.',
        summary: 'Two pawns on one file.',
        learn: [
          'Doubled pawns are two pawns of the same colour on one file.',
          'They cannot protect each other, and the front one blocks the one behind.',
          'They often come from a capture, such as a bishop taking a knight and a pawn recapturing.',
          'They are not always a flaw. The half-open file beside them can help your rooks.',
        ],
        board: { fen: '4k3/pppp1ppp/8/8/8/2P5/PPP2PPP/4K3 w - - 0 1', caption: 'White\'s pawns on c2 and c3 are doubled.', highlights: ['c2', 'c3'] },
      },
      {
        id: 'passed-pawns', title: 'Passed pawns', pool: null, spot: 'spot-passed', ask: 'Click the square.',
        summary: 'A pawn with a clear road to promotion.',
        learn: [
          'A passed pawn has no enemy pawns in front of it on its own file or the files beside it.',
          'An enemy piece can block or capture it, so it still needs support.',
          'Passed pawns are often especially dangerous in the endgame, where fewer pieces can stop them.',
          'Push it when it is safe, and support it with your king or pieces.',
        ],
        board: { fen: '4k3/2pppppp/8/P7/8/8/2PPPPPP/4K3 w - - 0 1', caption: 'White\'s pawn on a5 is passed: there is no Black pawn on the a- or b-file.', highlights: ['a5'] },
      },
      {
        id: 'backward-pawns', title: 'Backward pawns', pool: null, spot: 'spot-backward', ask: 'Click the square.',
        summary: 'Left behind, and the square in front is covered.',
        learn: [
          'A backward pawn is behind the pawns beside it, and cannot safely advance because an enemy pawn covers the square in front.',
          'It is a target. The other side can pile up on it, especially on a half-open file.',
          'The square in front of it is often a good place for an enemy piece.',
        ],
        board: { fen: '4k3/ppp2ppp/8/4p3/2P1P3/3P4/PP3PPP/4K3 w - - 0 1', caption: 'White\'s pawn on d3 is backward: its neighbours have moved ahead, and Black\'s pawn on e5 covers d4.', highlights: ['d3', 'd4'] },
      },
    ],
  },
  {
    id: 'piece-activity',
    title: 'Piece activity',
    description: 'Put your pieces where they work, and spot where the other side\'s do not.',
    lessons: [
      {
        id: 'outposts', title: 'Knight outposts', pool: null, spot: 'spot-outpost', ask: 'Click the square.',
        summary: 'A square no pawn can attack, where a knight can stay.',
        learn: [
          'An outpost is a square in the enemy\'s half that no enemy pawn can attack, usually supported by a pawn of your own.',
          'A knight on an outpost cannot be chased away by a pawn, so it can stay and cause trouble.',
          'Knights suit outposts well, because they are strongest close to the action.',
          'Look for squares on your fourth to sixth ranks that your pawns support and the enemy\'s pawns can never attack.',
        ],
        board: { fen: '4k3/pp3ppp/3p4/8/2P5/5N2/PP3PPP/4K3 w - - 0 1', caption: 'd5 is an outpost for White: the c4 pawn supports it, and no Black pawn can attack it.', highlights: ['d5'] },
      },
      {
        id: 'open-files', title: 'Open files', pool: null, spot: 'spot-open-file', ask: 'Click the file.',
        summary: 'No pawns in the way: a road for rooks.',
        learn: [
          'An open file is a file with no pawns of either colour on it.',
          'Rooks need open lines to work, so an open file is a road for them.',
          'A rook on an open file can sometimes reach the other side\'s back rank or attack pawns.',
          'Fight for the file by putting a rook on it, and double your rooks if you can.',
        ],
        board: { fen: '3rk3/ppp1pppp/8/8/8/8/PPP1PPPP/3RK3 w - - 0 1', caption: 'The d-file is open, and both rooks want it.' },
      },
      {
        id: 'bad-bishops', title: 'Good and bad bishops', pool: null, spot: 'spot-bad-bishop', ask: 'Click the square.',
        summary: 'A bishop hemmed in by its own pawns.',
        learn: [
          'A bishop moves on one colour of square. Your own pawns get in its way when they stand on that colour.',
          'A bishop hemmed in by its own pawns is a bad bishop: it has few squares to go to.',
          'To cure it, open the position, trade it, or move it outside the pawn chain.',
          'Pawns on the other colour are no problem, and they can guard squares your bishop cannot.',
        ],
        board: { fen: '2b1k3/1p1p1p1p/4p1p1/8/8/3P4/PPP2PP1/4K3 w - - 0 1', caption: 'Black\'s bishop on c8 cannot move: its own pawns stand on light squares.' },
      },
    ],
  },
  {
    id: 'quiet-moves',
    title: 'Quiet moves',
    description: 'Positions where the best move is not a capture or a check, but a strategic idea.',
    lessons: [
      {
        id: 'knight-to-outpost', title: 'Knight to the outpost', pool: 'strat-outpost',
        summary: 'A quiet move that puts a knight where no pawn can attack it.',
        learn: [
          'In these positions the best move is quiet: no capture and no check.',
          'It puts a knight on an outpost, a square a pawn supports and no enemy pawn can attack.',
          'Before you move, ask which squares the enemy pawns can never attack.',
        ],
        ask: 'Find the move that puts a knight on an outpost.',
      },
      {
        id: 'rook-to-open-file', title: 'Rook to the open file', pool: 'strat-open-file',
        summary: 'A quiet move that gives a rook a file with no pawns.',
        learn: [
          'In these positions the best move is quiet: no capture and no check.',
          'It puts a rook on a file with no pawns on it, although pieces can still block the line.',
          'Before you move, look for files that have been cleared of pawns.',
        ],
        ask: 'Find the move that puts a rook on an open file.',
      },
      {
        id: 'rook-to-seventh', title: 'Rook to the seventh', pool: 'strat-seventh',
        summary: 'A rook on the seventh rank attacks pawns from behind.',
        learn: [
          'The seventh rank is the row where the enemy\'s pawns start.',
          'A rook there attacks those pawns from the side, and they often have no pawn to protect them.',
          'It also keeps the enemy king shut in on its back rank.',
          'Look for a way to get a rook there when the enemy pawns are still on their starting squares.',
        ],
        ask: 'Find the move that puts a rook on the seventh rank.',
      },
    ],
  },
  {
    id: 'making-a-plan',
    title: 'Making a plan',
    description: 'What to do when there is no tactic to find.',
    lessons: [
      {
        id: 'count-first', title: 'Count before you plan', pool: null, ask: '',
        summary: 'Count the weaknesses first, then pick the plan.',
        learn: [
          'Before you choose a plan, ask four questions about the position.',
          'Who has more material? Whose king is safer? Whose pieces are more active? Where are the pawn weaknesses?',
          'Use the answers to look for candidate plans. Check concrete threats and tactics before deciding.',
          'Ask them again after every few moves, because the answers change.',
        ],
      },
      {
        id: 'worst-piece', title: 'Improve your worst piece', pool: null, ask: '',
        summary: 'When nothing is happening, find the piece that is doing least.',
        learn: [
          'When nothing is happening, find your least active piece.',
          'Ask where it would be better placed, and how to get it there.',
          'A small improvement, repeated, is how many strategic games are won.',
        ],
      },
      {
        id: 'attack-the-weakness', title: 'Attack the weakness', pool: null, ask: '',
        summary: 'A weakness only matters if you pressure it.',
        learn: [
          'A weakness matters most when your pieces can reach it and apply pressure.',
          'Put your pieces on an isolated or backward pawn, or on a weak square.',
          'Make your opponent defend, then look for a second weakness to stretch them.',
        ],
      },
    ],
  },
];

export const STRATEGY_COURSES = buildCourses('strategy', RAW);

/** Courses on the roadmap, shown as coming soon until they are built. */
export const PLANNED_STRATEGY_COURSES = [
  { id: 'piece-trades', title: 'When to trade pieces' },
  { id: 'space', title: 'Space and the centre' },
];
