// The Tactics catalogue: courses of one pattern each, split into lessons.
// A lesson is a short explanation, then puzzles from the Lichess puzzle
// database (CC0), prepared by scripts/build-tactics-pool.mjs into
// static/pools/tactics/<pool>.json. Endgames keep their own catalogue
// (levels.ts); this one is deliberately simple so Openings and Strategy can
// reuse its shape.

export interface TacticsLesson {
  id: string;
  title: string;
  summary: string;
  /** The pool file in static/pools/tactics, without the extension. */
  pool: string;
  /** The explanation, one short paragraph each. */
  learn: string[];
  /** The line the learner is asked to act on, ending the explanation. */
  ask: string;
  /** Puzzles in the lesson. The first few are guided with a hint arrow. */
  count: number;
}

export interface TacticsCourse {
  id: string;
  title: string;
  description: string;
  /** A position that shows the idea, for the course's card. */
  fen: string;
  lessons: TacticsLesson[];
}

export const TACTICS_COURSES: TacticsCourse[] = [
  {
    id: 'forks',
    title: 'Forks',
    description: 'One move, two targets. Win material by attacking two things at once.',
    fen: '6k1/5ppp/8/3q4/4N3/8/5PPP/6K1 w - - 0 1',
    lessons: [
      {
        id: 'knight-forks',
        title: 'Knight forks',
        summary: 'The knight forks best, because nothing can block it.',
        pool: 'fork-knight',
        learn: [
          'A fork is one move that attacks two things at once.',
          'Your opponent can only fix one problem, so you win the other.',
          'The knight is the best forking piece, because it jumps over everything.',
          'It also attacks in a pattern that no other piece uses, so players often miss it.',
          'Before every move, ask where your knight can land to attack two pieces.',
        ],
        ask: 'Find the knight move that forks.',
        count: 10,
      },
      {
        id: 'pawn-forks',
        title: 'Pawn forks',
        summary: 'A pawn push that attacks two pieces wins one of them.',
        pool: 'fork-pawn',
        learn: [
          'A pawn attacks the two squares diagonally in front of it.',
          'If enemy pieces stand on both squares, one pawn move attacks them both.',
          'Pieces are worth far more than a pawn, so this wins material.',
          'Check the squares diagonally ahead of every pawn you have.',
        ],
        ask: 'Find the pawn move that forks.',
        count: 10,
      },
      {
        id: 'queen-forks',
        title: 'Queen forks',
        summary: 'A check plus a loose piece: the king moves, the piece falls.',
        pool: 'fork-queen',
        learn: [
          'The queen attacks along lines and diagonals, so it can fork from far away.',
          'The most common queen fork gives check and attacks a second piece.',
          'The king has to deal with the check, so you take the other piece next.',
          'Look for a queen move that gives check and attacks something else.',
        ],
        ask: 'Find the queen move that forks.',
        count: 10,
      },
      {
        id: 'bishop-rook-forks',
        title: 'Bishop and rook forks',
        summary: 'Diagonals for bishops, ranks and files for rooks.',
        pool: 'fork-bishop-rook',
        learn: [
          'Bishops fork along diagonals, and rooks fork along ranks and files.',
          'Two enemy pieces on lines that cross one square are a target.',
          'A fork with check is the strongest, because the king cannot ignore it.',
          'Look for a square where your piece attacks two enemy pieces at once.',
        ],
        ask: 'Find the bishop or rook move that forks.',
        count: 10,
      },
    ],
  },
];

/** Courses on the roadmap, shown on the path as shells until they are built. */
export const PLANNED_TACTICS_COURSES = [
  { id: 'pins', title: 'Pins and skewers' },
  { id: 'discovered', title: 'Discovered attacks' },
  { id: 'back-rank', title: 'Back-rank mates' },
  { id: 'deflection', title: 'Deflection and removing the defender' },
  { id: 'mate-patterns', title: 'Mating patterns' },
];

export const tacticsCourse = (id: string) => TACTICS_COURSES.find((c) => c.id === id);
export const tacticsLesson = (courseId: string, lessonId: string) => {
  const course = tacticsCourse(courseId);
  const lesson = course?.lessons.find((l) => l.id === lessonId);
  return course && lesson ? { course, lesson } : null;
};
export const lessonKey = (courseId: string, lessonId: string) => `${courseId}/${lessonId}`;
