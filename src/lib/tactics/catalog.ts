// The Tactics catalogue: courses of one pattern each, split into lessons.
// A lesson is a short explanation, then puzzles from the Lichess puzzle
// database (CC0), prepared by scripts/build-tactics-pool.mjs into
// static/pools/tactics/<pool>.json. Endgames keep their own catalogue
// (levels.ts); this one is deliberately simple so Openings and Strategy can
// reuse its shape.

import { Chess } from 'chess.js';
import meta from './poolMeta.json';
import openingLines from './openingLines.json';

/** Puzzles in one lesson at most; a smaller pool gives a shorter lesson. */
const PER_LESSON = 10;
/** Questions in one "spot it" lesson. */
export const SPOT_PER_LESSON = 8;

/** The subjects whose courses are puzzle sets and short lessons (Endgames has its own catalogue). */
export type PuzzleSubject = 'tactics' | 'openings' | 'strategy';

export interface TacticsLesson {
  id: string;
  title: string;
  summary: string;
  /** The pool file in static/pools/tactics, without the extension. Null for a lesson that is only read. */
  pool: string | null;
  /** The explanation, one short paragraph each. */
  learn: string[];
  /** The line the learner is asked to act on, ending the explanation. Empty for a read-only lesson. */
  ask: string;
  /** "Spot it" questions instead of puzzles: a pool in static/pools/strategy, where the learner clicks a square. */
  spot?: string;
  /** A position to show beside the explanation, and what to notice: moves from the start in SAN, or a FEN. */
  board?: { line?: string; fen?: string; caption: string; highlights?: string[] };
  /**
   * An opening's practice: lines played on the board (SAN from the start, both sides), not puzzles. Tactics from games
   * that merely began with the opening are mostly long past it, so they did not practise the lesson. A variation has
   * its main line; a trap has two, springing it and not falling for it.
   */
  lines?: LinePart[];
  /** Puzzles in the lesson: PER_LESSON, or the whole pool if it is smaller; SPOT_PER_LESSON questions for a spot lesson. A read-only lesson and a line count as 1. */
  count: number;
}

/** One line of an opening lesson's practice. */
export interface LinePart {
  /** What the line is called ("the Advance Variation", "Spring the trap"). */
  title: string;
  /** The moves from the start, in SAN, space separated. */
  line: string;
  /** The side it is shown from: the side that plays it. */
  orientation: 'white' | 'black';
  /** What to do in it, said as it starts. */
  goal?: string;
  /** The opening's name from the half-move where it takes it (from the masters database). */
  names?: Record<number, string>;
}

export interface TacticsCourse {
  id: string;
  subject: PuzzleSubject;
  title: string;
  description: string;
  /** A position that shows the idea, for the course's card. */
  fen: string;
  lessons: TacticsLesson[];
}

export type RawLesson = Omit<TacticsLesson, 'count'>;

/** The position a lesson's board shows. */
export function boardFen(board: NonNullable<TacticsLesson['board']>): string | null {
  if (board.fen) { try { return new Chess(board.fen).fen(); } catch { return null; } }
  return board.line ? fenAfter(board.line) : null;
}
export interface RawCourse { id: string; title: string; description: string; lessons: RawLesson[] }

const FALLBACK_FEN = '6k1/5ppp/8/3q4/4N3/8/5PPP/6K1 w - - 0 1';

/** The position after a line of SAN moves from the start, or null if the line is not legal. */
export function fenAfter(line: string): string | null {
  const game = new Chess();
  try {
    for (const san of line.split(/\s+/).filter(Boolean)) game.move(san);
    return game.fen();
  } catch {
    return null;
  }
}

const RAW: RawCourse[] = [
  {
    id: 'hanging-pieces',
    title: 'Hanging pieces',
    description: 'Free pieces and fair trades. Check what defends a piece before you take it.',
    lessons: [
      {
        id: 'free-pieces', title: 'Is it defended?', pool: 'hanging-piece',
        summary: 'Take what nothing defends, and leave what something does.',
        learn: [
          'A piece is hanging when nothing defends it.',
          'If you take it and nothing can take your piece back, you have won it for free.',
          'Pieces that look free are often defended, and taking one can cost you far more than you win.',
          'Before every capture, ask one question: what defends it?',
        ],
        ask: 'Take the piece that nothing defends.',
        board: { fen: '6k1/pp3p1p/6p1/3r4/8/2N5/PP3PPP/6K1 w - - 0 1', caption: 'The rook on d5 has no defender, so the knight takes it for free.', highlights: ['d5'] },
      },
      {
        id: 'trade-up', title: 'Take bigger with smaller', pool: 'trade-up',
        summary: 'A defended piece can still be won, if you take it with less.',
        learn: [
          'Pieces are worth different amounts: a pawn is 1, a knight or bishop 3, a rook 5 and a queen 9.',
          'A defended piece can still be won, if you take it with something worth less.',
          'Even if they take back, you come out ahead.',
          'Count what you give and what you get before you capture.',
        ],
        ask: 'Take the piece with the one that is worth less.',
        board: { fen: '6k1/5pp1/4p2p/3q4/8/8/3R1PPP/5RK1 w - - 0 1', caption: 'The queen is defended by the pawn, but a rook is worth far less than a queen.', highlights: ['d5'] },
      },
      {
        id: 'trapped-piece', title: 'Trapped pieces', pool: 'trapped-piece',
        summary: 'A piece with no safe square is as good as lost.',
        learn: [
          'A piece can be lost without being attacked by a bigger piece: it just has nowhere safe to go.',
          'Count the squares it can move to, and ask whether each one is attacked.',
          'Often the trap is a quiet move that takes away the last escape square.',
          'Look for a piece deep in your side of the board, or a rook or queen in a corner.',
        ],
        ask: 'Find the move that traps the piece.',
      },
    ],
  },
  {
    id: 'forks',
    title: 'Forks',
    description: 'One move, two targets. Win material by attacking two things at once.',
    lessons: [
      {
        id: 'knight-forks', title: 'Knight forks', pool: 'fork-knight',
        summary: 'A knight jumps, so nothing can block its fork.',
        learn: [
          'A fork is one move that attacks two things at once.',
          'A good fork creates threats that are hard to answer at the same time.',
          'The knight is the best forking piece, because it jumps over everything.',
          'It also attacks in a pattern that no other piece uses, so players often miss it.',
          'Before every move, ask where your knight can land to attack two pieces.',
        ],
        ask: 'Find the knight move that forks.',
      },
      {
        id: 'pawn-forks', title: 'Pawn forks', pool: 'fork-pawn',
        summary: 'A pawn move can attack two pieces at once.',
        learn: [
          'A pawn attacks the two squares diagonally in front of it.',
          'If enemy pieces stand on both squares, one pawn move attacks them both.',
          'A well-timed fork can win material, but check whether the pawn can be captured.',
          'Check the squares diagonally ahead of every pawn you have.',
        ],
        ask: 'Find the pawn move that forks.',
      },
      {
        id: 'queen-forks', title: 'Queen forks', pool: 'fork-queen',
        summary: 'A check plus a loose piece: the king moves, the piece falls.',
        learn: [
          'The queen attacks along lines and diagonals, so it can fork from far away.',
          'The most common queen fork gives check and attacks a second piece.',
          'The king has to deal with the check, so you take the other piece next.',
          'Look for a queen move that gives check and attacks something else.',
        ],
        ask: 'Find the queen move that forks.',
      },
      {
        id: 'bishop-rook-forks', title: 'Bishop and rook forks', pool: 'fork-bishop-rook',
        summary: 'Diagonals for bishops, ranks and files for rooks.',
        learn: [
          'Bishops fork along diagonals, and rooks fork along ranks and files.',
          'Two enemy pieces on lines that cross one square are a target.',
          'A fork with check is the strongest, because the king cannot ignore it.',
          'Look for a square where your piece attacks two enemy pieces at once.',
        ],
        ask: 'Find the bishop or rook move that forks.',
      },
    ],
  },
  {
    id: 'pins-skewers',
    title: 'Pins and skewers',
    description: 'Attack along a line, then win what is stuck or what is behind.',
    lessons: [
      {
        id: 'pin-to-king', title: 'Pinning to the king', pool: 'pin-king',
        summary: 'A piece pinned to its king cannot legally move.',
        learn: [
          'A pin attacks a piece that cannot move without exposing something more valuable behind it.',
          'When that piece shields its king, it cannot legally move off the line of attack.',
          'That makes it a sitting target, and you can attack it again and again.',
          'Only bishops, rooks and queens can pin, because they attack along lines.',
          'Look for a line that runs from your piece, through an enemy piece, to their king.',
        ],
        ask: 'Find the move that pins a piece to the king.',
      },
      {
        id: 'pin-to-piece', title: 'Pinning to a bigger piece', pool: 'pin-valuable',
        summary: 'Moving may expose the queen or rook behind it.',
        learn: [
          'A pin does not need the king. Any piece can be pinned to something worth more.',
          'The pinned piece can legally move, but doing so may leave the piece behind it under attack.',
          'So it is half stuck, and often cannot defend or escape.',
          'Look for a line through an enemy knight or bishop to their queen or rook.',
        ],
        ask: 'Find the move that pins a piece to a bigger one.',
      },
      {
        id: 'skewers', title: 'Skewers', pool: 'skewer',
        summary: 'A pin in reverse: the big piece moves, the one behind falls.',
        learn: [
          'A skewer is a pin in reverse.',
          'You attack the more valuable piece first. When it moves away, you take what was behind it.',
          'Skewers often come with check, because the king has to move.',
          'Look for a king or queen with another piece lined up behind it.',
        ],
        ask: 'Find the skewer.',
      },
    ],
  },
  {
    id: 'discovered',
    title: 'Discovered attacks',
    description: 'Move one piece to unleash another.',
    lessons: [
      {
        id: 'discovered-check', title: 'Discovered check', pool: 'discovered-check',
        summary: 'Move a piece out of the way and check with the one behind it.',
        learn: [
          'A discovered attack is when one piece moves and uncovers an attack from a piece behind it.',
          'When the uncovered attack is on the king, it is a discovered check.',
          'The opponent has to answer the check, which can make a second threat harder to stop.',
          'Sometimes the moving piece can create that second threat.',
          'Look for your bishop, rook or queen hiding behind one of your own pieces.',
        ],
        ask: 'Find the move that uncovers a check.',
      },
      {
        id: 'discovered-attack', title: 'Discovered attacks', pool: 'discovered-attack',
        summary: 'The uncovered attack can hit a queen or rook, not just the king.',
        learn: [
          'The uncovered attack does not have to be on the king.',
          'If the piece behind attacks a queen or a rook, you are making a real threat.',
          'The piece that moved can attack something too, so you make two threats at once.',
          'Look for a line from your bishop, rook or queen to a big piece, blocked only by your own piece.',
        ],
        ask: 'Find the move that uncovers an attack.',
      },
      {
        id: 'double-check', title: 'Double check', pool: 'double-check',
        summary: 'Two checks at once: the king has to move.',
        learn: [
          'A double check is two checks at once, one from the piece that moved and one it uncovered.',
          'You cannot block or capture two checking pieces with one move.',
          'So the king has to move, and nothing else will do.',
          'Because the reply is forced, a double check is often the start of a mating attack.',
        ],
        ask: 'Find the double check.',
      },
    ],
  },
  {
    id: 'back-rank',
    title: 'Back-rank mates',
    description: 'Checkmate a king trapped behind its own pawns.',
    lessons: [
      {
        id: 'back-rank-1', title: 'Back-rank mate in 1', pool: 'back-rank-1',
        summary: 'A rook or queen checks along the last row and the king cannot run.',
        learn: [
          'A back-rank mate is checkmate on the first or last row of the board.',
          'It works when the king is shut in by its own pawns.',
          'A rook or queen gives check along the row, and the king has no square to escape to.',
          'Look for an enemy king with pawns in front of it, and a way to check along its row.',
        ],
        ask: 'Find the checkmate.',
      },
      {
        id: 'back-rank-2', title: 'Back-rank mate in 2', pool: 'back-rank-2',
        summary: 'Clear the guard first, then mate on the back row.',
        learn: [
          'Sometimes the back row is guarded, so the mate needs a first move to clear the way.',
          'That first move can be a check or a capture that removes the guard.',
          'Then the back-rank mate follows.',
          'Ask what stops the mate, then look for a move that gets rid of it.',
        ],
        ask: 'Find the first move of a mate in 2.',
      },
      {
        id: 'back-rank-3', title: 'Back-rank mate in 3', pool: 'back-rank-3',
        summary: 'Longer lines built on the same idea.',
        learn: [
          'Longer back-rank mates build on the same idea.',
          'Each of your moves forces a reply, until the back row falls.',
          'Keep asking what the king can do, and what still guards the row.',
        ],
        ask: 'Find the first move of a mate in 3.',
      },
    ],
  },
  {
    id: 'remove-defender',
    title: 'Removing the defender',
    description: 'Win a piece by taking away whatever guards it, or by dragging it off its post.',
    lessons: [
      {
        id: 'take-the-defender', title: 'Take the defender', pool: 'remove-defender',
        summary: 'Capture the guard, and the piece it protected is next.',
        learn: [
          'A defender may prevent you from taking a piece without losing material.',
          'So take away the defender first.',
          'Check whether the target has other defenders before taking it.',
          'Look for a piece that is doing an important job, and capture it.',
        ],
        ask: 'Find the move that removes the defender.',
      },
      {
        id: 'deflection', title: 'Deflection', pool: 'deflection',
        summary: 'Drag a defender away from the job it was doing.',
        learn: [
          'A deflection forces a defender to leave the square or line it was guarding.',
          'You usually do it with a check, a capture or a threat that the defender must answer.',
          'Once it has moved, the piece it guarded is open, or a mate is on.',
          'Ask what the key defender is doing, and what happens if it has to go.',
        ],
        ask: 'Find the deflection.',
      },
      {
        id: 'decoy', title: 'Decoy', pool: 'decoy',
        summary: 'Lure a piece onto a square where it can be won.',
        learn: [
          'A decoy offers a piece a square it cannot resist, or has to take.',
          'Often it is a sacrifice that pulls the king or the queen onto a square where a fork or a mate follows.',
          'The sacrifice is only worth it if the next move wins more than you gave.',
          'Look at the square you are luring the piece to, and what attacks it there.',
        ],
        ask: 'Find the decoy.',
      },
    ],
  },
  {
    id: 'overloaded-pieces',
    title: 'Overloaded pieces',
    description: 'One defender, two jobs. Make it do one, and win what the other was guarding.',
    lessons: [
      {
        id: 'two-jobs', title: 'One piece, two jobs', pool: 'overloaded',
        summary: 'Make a defender choose, and take what it gave up.',
        learn: [
          'Some defenders are guarding two things at once.',
          'A piece can only stand on one square, so it cannot do both if you make it choose.',
          'Check or capture on one of its squares, and it has to leave the other.',
          'Before you attack, list everything the defender guards.',
        ],
        ask: 'Find the move that overloads the defender.',
      },
      {
        id: 'capture-to-overload', title: 'Capture to overload', pool: 'overloaded-cd',
        summary: 'A capture the defender has to answer, then the piece it left.',
        learn: [
          'The quickest way to make a defender choose is to take something it guards.',
          'If it takes back, it has left its other job.',
          'If it does not take back, you are a piece up anyway.',
          'Look for a piece guarded only once by a defender that is also guarding something else.',
        ],
        ask: 'Find the capture that overloads the defender.',
      },
    ],
  },
  {
    id: 'mate-patterns',
    title: 'Mating patterns',
    description: 'Five checkmates worth knowing by sight.',
    lessons: [
      {
        id: 'smothered-mate', title: 'Smothered mate', pool: 'mate-smothered',
        summary: 'A knight mates a king boxed in by its own pieces.',
        learn: [
          'A smothered mate is checkmate by a knight, where the king cannot move because its own pieces surround it.',
          'A knight\'s check cannot be blocked, which is why this works.',
          'Look for a king boxed in by its own pieces, and a square where a knight gives check.',
        ],
        ask: 'Find the smothered mate.',
      },
      {
        id: 'arabian-mate', title: 'Arabian mate', pool: 'mate-arabian',
        summary: 'A knight and a rook trap the king in the corner.',
        learn: [
          'In the Arabian mate, a knight and a rook trap the king in a corner.',
          'The rook gives check from next to the king, and the knight protects the rook.',
          'The king in the corner has nowhere to go.',
        ],
        ask: 'Find the Arabian mate.',
      },
      {
        id: 'anastasia-mate', title: 'Anastasia\'s mate', pool: 'mate-anastasia',
        summary: 'A knight and a rook trap the king against the edge.',
        learn: [
          'In Anastasia\'s mate, the king is trapped between the edge of the board and one of its own pieces.',
          'A knight takes away escape squares, and a rook or queen gives the check.',
          'Look for a king on the edge of the board with its own piece beside it.',
        ],
        ask: 'Find Anastasia\'s mate.',
      },
      {
        id: 'boden-mate', title: 'Boden\'s mate', pool: 'mate-boden',
        summary: 'Two bishops on crossing diagonals.',
        learn: [
          'Boden\'s mate is checkmate by two bishops on criss-crossing diagonals.',
          'The king is hemmed in by its own pieces, so the bishops only need to attack it.',
          'Look for a king with its own pieces beside it, and two bishops that can cross.',
        ],
        ask: 'Find Boden\'s mate.',
      },
      {
        id: 'hook-mate', title: 'Hook mate', pool: 'mate-hook',
        summary: 'A rook, a knight and a pawn work together.',
        learn: [
          'A hook mate uses a rook, a knight and a pawn.',
          'One enemy pawn also limits the king\'s escape.',
          'The pieces work as a team, so look for a rook check that the knight and pawn support.',
        ],
        ask: 'Find the hook mate.',
      },
    ],
  },
  {
    id: 'mate-in-two-three',
    title: 'Mate in two and three',
    description: 'Forced mates that take two or three moves. Find the line that works against every reply.',
    lessons: [
      {
        id: 'mate-in-two', title: 'Mate in two', pool: 'mate-two',
        summary: 'Move, they answer, and you give checkmate.',
        learn: [
          'A mate in two is a forcing line: you move, your opponent answers, and your next move is checkmate.',
          'Start with the moves that leave your opponent no choice: checks first, then captures, then threats.',
          'List the squares the king can reach, and ask which of your moves takes them all away.',
          'Check that the line works against every reply, not just the one you hope for.',
        ],
        ask: 'Find the first move of the mate.',
      },
      {
        id: 'mate-in-three', title: 'Mate in three', pool: 'mate-three',
        summary: 'One more move, so the first one is often a quiet threat or a sacrifice.',
        learn: [
          'Mate in three adds one more move, so the first move is often a check that drives the king, or a threat.',
          'Work backwards: picture the final mating position, then ask what has to be true to reach it.',
          'Look for checks that push the king onto a worse square.',
          'Count every reply your opponent has. A forced mate works against all of them.',
        ],
        ask: 'Find the first move of the mate.',
      },
    ],
  },
  {
    id: 'king-attack',
    title: 'Sacrifices for mate',
    description: 'Give something up to open the king. If the attack ends in checkmate, it is sound.',
    lessons: [
      {
        id: 'sacrifice-for-mate', title: 'Sacrifice for mate', pool: 'sacrifice-mate',
        summary: 'Give up a piece to drag a defender away or open a line.',
        learn: [
          'Sometimes the quickest way to a mate is to give something up.',
          'A sacrifice can pull a defender away, open a line, or drag the king into the open.',
          'Before you sacrifice, check where the attack ends. If it ends in checkmate, it is sound.',
          'Look for a king with few defenders, and for checks that cannot be ignored.',
        ],
        ask: 'Find the sacrifice.',
      },
      {
        id: 'exposed-king', title: 'The exposed king', pool: 'exposed-king',
        summary: 'When the king has lost its pawn cover, attack it.',
        learn: [
          'A king without its pawn cover is much easier to attack.',
          'Look for lines that lead to it: open files, diagonals, and squares your pieces can reach with check.',
          'Sacrifices are often worth it when they open those lines and the king cannot hide.',
          'Count your attackers against its defenders before you give anything up.',
        ],
        ask: 'Find the attack.',
      },
    ],
  },
  {
    id: 'clever-moves',
    title: 'Clever moves',
    description: 'In-between moves, blocks and clearing the way: tactics that break the usual pattern.',
    lessons: [
      {
        id: 'zwischenzug', title: 'The in-between move', pool: 'zwischenzug',
        summary: 'A check or a threat before the move everyone expects.',
        learn: [
          'A zwischenzug is a move you play before the obvious reply.',
          'Instead of recapturing at once, you make a check or a bigger threat first.',
          'Your opponent has to answer it, and then you recapture with a better position.',
          'When a trade starts, ask whether there is a stronger move before taking back.',
        ],
        ask: 'Find the in-between move.',
      },
      {
        id: 'interference', title: 'Interference', pool: 'interference',
        summary: 'Land a piece between a defender and what it guards.',
        learn: [
          'Interference puts a piece on the line between two enemy pieces, so one stops defending the other.',
          'The piece you place can often be taken, but if it does, the defence falls apart.',
          'Look for two enemy pieces that guard each other along a line.',
          'It is a rarer pattern, but it wins games when it comes up.',
        ],
        ask: 'Find the interference.',
      },
      {
        id: 'clearance', title: 'Clearance', pool: 'clearance',
        summary: 'Move a piece out of the way so another can act.',
        learn: [
          'A clearance moves a piece off a square or a line so that another piece can use it.',
          'The piece that moves usually does so with a check or a capture, so your opponent has no time to react.',
          'Look for your own pieces that are blocking a long diagonal, file or a square that a knight needs.',
          'Ask what would happen if the piece were not there.',
        ],
        ask: 'Find the clearance.',
      },
      {
        id: 'xray', title: 'X-ray attacks', pool: 'xray',
        summary: 'A piece attacks through another piece.',
        learn: [
          'An x-ray means a piece attacks or defends a square through another piece that stands in its line.',
          'When the front piece moves or is taken, the back piece suddenly hits the target.',
          'It often shows up on a file with two rooks, or a queen behind a bishop.',
          'Look at what stands behind the first piece in a line.',
        ],
        ask: 'Find the x-ray tactic.',
      },
    ],
  },
];

const sizeOf = (pool: string) => (meta as Record<string, { size: number }>)[pool]?.size ?? PER_LESSON;

/** Openings played as Black, by course, then by lesson where a course has both sides' openings. */
const BLACK_COURSES = new Set(['french-defence', 'caro-kann', 'sicilian-defence', 'kings-indian']);
const BLACK_LESSONS = new Set(['scandinavian', 'dutch', 'nimzo-indian', 'queens-gambit-declined', 'queens-gambit-accepted', 'slav', 'semi-slav', 'albin']);
const WHITE_LESSONS = new Set(['kings-indian-attack']);

/**
 * The variations of an opening (pools `open-*`) are practised by playing their line; the traps course keeps its
 * puzzles. The line is the lesson's own moves taken on to eight moves a side with the masters' main theory
 * (openingLines.json, built by scripts/tactics/extend-opening-lines.ts), or just its own moves if it is not there.
 */
function asLine(courseId: string, lesson: RawLesson): TacticsLesson | null {
  if (courseId === 'opening-traps') return TRAPS[lesson.id] ? { ...lesson, pool: null, ask: '', lines: TRAPS[lesson.id], count: 1 } : null;
  if (!lesson.pool?.startsWith('open-') || !lesson.board?.line) return null;
  const black = !WHITE_LESSONS.has(lesson.id) && (BLACK_COURSES.has(courseId) || BLACK_LESSONS.has(lesson.id));
  const theory = (openingLines as Record<string, { line: string; names: Record<string, string> }>)[lesson.id];
  const line = theory?.line.startsWith(lesson.board.line) ? theory.line : lesson.board.line;
  const names = theory ? Object.fromEntries(Object.entries(theory.names).map(([at, name]) => [Number(at), name])) : undefined;
  return { ...lesson, pool: null, ask: '', lines: [{ title: lesson.title, line, orientation: black ? 'black' : 'white', names }], count: 1 };
}

/**
 * The opening traps are practised on their own moves: springing the trap (to the mate, or the material it wins), then
 * not falling for it (the same start, met the right way). Each line was checked with Stockfish: the trap ends in mate
 * or wins a piece, and the right reply leaves the defender fine (or a pawn down rather than mated, in Legall's trap).
 */
const SPRING = 'Spring the trap';
const AVOID = "Don't fall for it";
const TRAPS: Record<string, LinePart[]> = {
  'scholars-mate': [
    { title: SPRING, line: 'e4 e5 Qh5 Nc6 Bc4 Nf6 Qxf7#', orientation: 'white', goal: 'As White: aim the queen and the bishop at f7, and mate there when Black forgets it.' },
    { title: AVOID, line: 'e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6', orientation: 'black', goal: 'As Black: block the queen with g6, then guard f7 with the knight.' },
  ],
  'legalls-trap': [
    { title: SPRING, line: 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#', orientation: 'white', goal: 'As White: break the pin and leave the queen. If Black takes it, the bishop and the knights mate.' },
    { title: AVOID, line: 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 dxe5 Qxg4', orientation: 'black', goal: "As Black: don't take the queen. Take the knight instead: a pawn down, but no mate." },
  ],
  'elephant-trap': [
    { title: SPRING, line: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 Nxd5 Nxd5 Bxd8 Bb4+ Qd2 Bxd2+ Kxd2 Kxd8', orientation: 'black', goal: 'As Black: let White grab d5 and your queen, then the bishop check wins everything back and a piece more.' },
    { title: AVOID, line: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 e3 c6 Bd3 Be7', orientation: 'white', goal: "As White: the pawn on d5 is bait. Don't take it; develop instead." },
  ],
  'englund-gambit': [
    { title: SPRING, line: 'd4 e5 dxe5 Nc6 Nf3 Qe7 Bf4 Qb4+ Bd2 Qxb2 Bc3 Bb4 Qd2 Bxc3 Qxc3 Qc1#', orientation: 'black', goal: 'As Black: check on b4, take on b2, and mate on c1 when White chases the queen carelessly.' },
    { title: AVOID, line: 'd4 e5 dxe5 Nc6 Nf3 Qe7 Bf4 Qb4+ Nc3 Qxb2 Nd5 Kd8 Bd2', orientation: 'white', goal: 'As White: block with the knight. When the queen takes b2, the knight jumps to d5 and Black is in trouble.' },
  ],
  'stafford-gambit': [
    { title: SPRING, line: 'e4 e5 Nf3 Nf6 Nxe5 Nc6 Nxc6 dxc6 d3 Bc5 Bg5 Nxe4 Bxd8 Bxf2+ Ke2 Bg4#', orientation: 'black', goal: 'As Black: give up the queen. If White takes it, the bishops mate the king in the middle.' },
    { title: AVOID, line: 'e4 e5 Nf3 Nf6 Nxe5 Nc6 Nxc6 dxc6 d3 Bc5 Be2 h5 c3 Ng4 d4', orientation: 'white', goal: "As White: don't pin the knight. Develop, guard f2, and the extra pawn is yours." },
  ],
};

/** Turn a subject's course definitions into courses: puzzle counts and a card position come from the data. */
export function buildCourses(subject: PuzzleSubject, raw: RawCourse[]): TacticsCourse[] {
  return raw.map((course) => {
    const first = course.lessons[0];
    const poolFen = first.pool || first.spot ? (meta as Record<string, { fen: string }>)[(first.pool ?? first.spot)!]?.fen : '';
    return {
      ...course,
      subject,
      fen: poolFen || (first.board && boardFen(first.board)) || FALLBACK_FEN,
      lessons: course.lessons.map((lesson) => asLine(course.id, lesson) ?? { ...lesson, count: lesson.pool ? Math.min(PER_LESSON, sizeOf(lesson.pool)) : lesson.spot ? Math.min(SPOT_PER_LESSON, sizeOf(lesson.spot)) : 1 }),
    };
  });
}

export const TACTICS_COURSES: TacticsCourse[] = buildCourses('tactics', RAW);

/** Courses on the roadmap, shown as coming soon until they are built. */
// Deflection and in-between moves are lessons in Removing the defender and Clever moves; overloading is its own course.
export const PLANNED_TACTICS_COURSES: { id: string; title: string }[] = [];

export const lessonKey = (courseId: string, lessonId: string) => `${courseId}/${lessonId}`;
