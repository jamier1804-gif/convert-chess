// The Tactics catalogue: courses of one pattern each, split into lessons.
// A lesson is a short explanation, then puzzles from the Lichess puzzle
// database (CC0), prepared by scripts/build-tactics-pool.mjs into
// static/pools/tactics/<pool>.json. Endgames keep their own catalogue
// (levels.ts); this one is deliberately simple so Openings and Strategy can
// reuse its shape.

import { Chess } from 'chess.js';
import meta from './poolMeta.json';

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
  /** Puzzles in the lesson: PER_LESSON, or the whole pool if it is smaller; SPOT_PER_LESSON questions for a spot lesson. A read-only lesson counts as 1. */
  count: number;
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
    id: 'forks',
    title: 'Forks',
    description: 'One move, two targets. Win material by attacking two things at once.',
    lessons: [
      {
        id: 'knight-forks', title: 'Knight forks', pool: 'fork-knight',
        summary: 'The knight forks best, because nothing can block it.',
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
    description: 'Win a piece by taking away whatever guards it.',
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
];

const sizeOf = (pool: string) => (meta as Record<string, { size: number }>)[pool]?.size ?? PER_LESSON;

/** Turn a subject's course definitions into courses: puzzle counts and a card position come from the data. */
export function buildCourses(subject: PuzzleSubject, raw: RawCourse[]): TacticsCourse[] {
  return raw.map((course) => {
    const first = course.lessons[0];
    const poolFen = first.pool || first.spot ? (meta as Record<string, { fen: string }>)[(first.pool ?? first.spot)!]?.fen : '';
    return {
      ...course,
      subject,
      fen: poolFen || (first.board && boardFen(first.board)) || FALLBACK_FEN,
      lessons: course.lessons.map((lesson) => ({ ...lesson, count: lesson.pool ? Math.min(PER_LESSON, sizeOf(lesson.pool)) : lesson.spot ? Math.min(SPOT_PER_LESSON, sizeOf(lesson.spot)) : 1 })),
    };
  });
}

export const TACTICS_COURSES: TacticsCourse[] = buildCourses('tactics', RAW);

/** Courses on the roadmap, shown as coming soon until they are built. */
export const PLANNED_TACTICS_COURSES = [
  { id: 'deflection', title: 'Deflection' },
  { id: 'overloading', title: 'Overloaded pieces' },
  { id: 'zwischenzug', title: 'In-between moves' },
];

export const lessonKey = (courseId: string, lessonId: string) => `${courseId}/${lessonId}`;
