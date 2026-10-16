import type { PracticeThemeId } from '$lib/practice/themes';

/**
 * The ConvertChess endgame ladder. Each level lists the skills a player is
 * expected to know at that stage, the existing lessons that teach them, and
 * (once built) an exam that tests them against the tablebase.
 *
 * A level number is a ConvertChess Endgame Level, not a rating. It is not
 * calibrated against FIDE, Lichess or Chess.com ratings and must never be
 * presented as one.
 */

export type LevelId = 1000 | 1200 | 1400 | 1600 | 1800 | 2000;

export interface LessonRef {
  courseId: string;
  lessonId: string;
}

export interface LevelSkill {
  id: string;
  name: string;
  lessons: LessonRef[];
  /** Exam positions for this skill come from this practice theme. */
  examTheme?: PracticeThemeId;
}

export interface Level {
  id: LevelId;
  /** "1600", or "2000+" for the top level. */
  label: string;
  name: string;
  summary: string;
  skills: LevelSkill[];
  /** The level's exam can be taken now. Otherwise it shows as coming soon. */
  examLive: boolean;
}

/** Every exam is this many positions. */
export const EXAM_SIZE = 10;
/** Positions needed to pass. A full score earns the perfect (gold) mark. */
export const EXAM_PASS_MARK = 8;

export const LEVEL_DISCLAIMER =
  'ConvertChess Endgame Levels are training milestones, not a rating comparable to FIDE, Lichess or Chess.com.';

const lesson = (courseId: string, lessonId: string): LessonRef => ({ courseId, lessonId });

export const LEVELS: readonly Level[] = [
  {
    id: 1000,
    label: '1000',
    name: 'Essential mates',
    summary: 'Checkmate with a queen or a rook, and finish the job without stalemating.',
    skills: [
      { id: 'queen-mate', name: 'Queen checkmate', lessons: [lesson('basic-checkmates', 'queen-shrink-the-box')], examTheme: 'queen-mate' },
      { id: 'rook-mate', name: 'Rook checkmate', lessons: [lesson('basic-checkmates', 'rook-build-the-barrier')], examTheme: 'rook-mate' },
      {
        id: 'ladder-mates',
        name: 'Ladder mates',
        lessons: [lesson('basic-checkmates', 'two-rook-ladder'), lesson('basic-checkmates', 'queen-rook-ladder')],
        examTheme: 'ladder-mate',
      },
    ],
    examLive: true,
  },
  {
    id: 1200,
    label: '1200',
    name: 'King and pawn fundamentals',
    summary: 'The rule of the square, opposition and walking a passed pawn home.',
    skills: [
      { id: 'square', name: 'Rule of the square', lessons: [lesson('pawn-endgame-fundamentals', 'rule-of-the-square-box')], examTheme: 'square' },
      {
        id: 'opposition',
        name: 'Opposition',
        lessons: [lesson('pawn-endgame-fundamentals', 'opposition-white-to-move'), lesson('pawn-endgame-fundamentals', 'distant-opposition-1')],
        examTheme: 'opposition',
      },
      {
        id: 'passed-pawns',
        name: 'Passed pawns',
        lessons: [lesson('pawn-endgame-fundamentals', 'promoting-passed-pawn-1'), lesson('pawn-endgame-fundamentals', 'creating-passed-pawn-1')],
        examTheme: 'passed-pawn',
      },
      { id: 'pawn-race', name: 'Pawn races', lessons: [lesson('pawn-endgame-fundamentals', 'pawn-race-1')], examTheme: 'pawn-race' },
    ],
    examLive: true,
  },
  {
    id: 1400,
    label: '1400',
    name: 'Winning and drawing technique',
    summary: 'Harder pawn endings, active king play, the classic draws, and queen against pawn.',
    skills: [
      {
        id: 'kp-draws',
        name: 'King and pawn draws',
        lessons: [
          lesson('advanced-pawn-endgames', 'pawn-draws-1'),
          lesson('advanced-pawn-endgames', 'rook-pawn-draws-1'),
          lesson('advanced-pawn-endgames', 'king-sixth-1'),
        ],
        examTheme: 'kp-draw',
      },
      {
        id: 'king-manoeuvres',
        name: 'King manoeuvres',
        lessons: [
          lesson('advanced-pawn-endgames', 'outflank-round-1'),
          lesson('advanced-pawn-endgames', 'shoulder-check-1'),
          lesson('advanced-pawn-endgames', 'triangulation-tempo-1'),
        ],
        examTheme: 'king-manoeuvre',
      },
      {
        id: 'pawn-play',
        name: 'Breakthroughs and passers',
        lessons: [
          lesson('pawn-endgame-fundamentals', 'pawn-breakthroughs'),
          lesson('advanced-pawn-endgames', 'connected-pawns-1'),
          lesson('advanced-pawn-endgames', 'outside-passer-1'),
          lesson('advanced-pawn-endgames', 'reti-1'),
        ],
        examTheme: 'pawn-majority',
      },
      { id: 'queen-vs-pawn', name: 'Queen against pawn', lessons: [lesson('queen-vs-pawn-endgames', 'queen-pawn-1')], examTheme: 'queen-vs-pawn' },
    ],
    examLive: true,
  },
  {
    id: 1600,
    label: '1600',
    name: 'Rook endgame mastery',
    summary: 'Win the Lucena, hold the Philidor, and keep your rook active.',
    skills: [
      { id: 'lucena', name: 'Lucena: building the bridge', lessons: [lesson('rook-endgames', 'rook-lucena-1')], examTheme: 'lucena' },
      { id: 'philidor', name: 'Philidor: the third-rank defence', lessons: [lesson('rook-endgames', 'rook-philidor-1')], examTheme: 'philidor' },
      {
        id: 'rook-activity',
        name: 'Rook activity',
        lessons: [lesson('rook-endgames', 'rook-passive-1'), lesson('rook-endgames', 'rook-seventh-1')],
      },
    ],
    examLive: true,
  },
  {
    id: 1800,
    label: '1800',
    name: 'Advanced conversion',
    summary: 'Corresponding squares and the queen-against-pawn endings that are draws.',
    skills: [
      { id: 'corresponding-squares', name: 'Corresponding squares', lessons: [lesson('advanced-pawn-endgames', 'corresponding-squares-1')], examTheme: 'corresponding-squares' },
      {
        id: 'queen-vs-pawn-draws',
        name: 'Queen against rook and bishop pawns',
        lessons: [lesson('queen-vs-pawn-endgames', 'queen-rook-pawn-1'), lesson('queen-vs-pawn-endgames', 'queen-bishop-pawn-1')],
        examTheme: 'queen-vs-pawn-draw',
      },
    ],
    examLive: true,
  },
  {
    id: 2000,
    label: '2000+',
    name: 'Expert technique',
    summary: 'Complex defensive resources and demanding technical conversions.',
    skills: [],
    examLive: false,
  },
];

export function levelById(id: number): Level | null {
  return LEVELS.find((level) => level.id === id) ?? null;
}

export function levelLessons(level: Level): LessonRef[] {
  return level.skills.flatMap((skill) => skill.lessons);
}

/** How many positions of each examined skill a level's exam uses, summing to EXAM_SIZE. */
export function examPlan(level: Level): { theme: PracticeThemeId; skillId: string; count: number }[] {
  const examined = level.skills.filter((skill) => skill.examTheme);
  if (!examined.length) return [];
  const base = Math.floor(EXAM_SIZE / examined.length);
  let extra = EXAM_SIZE - base * examined.length;
  return examined.map((skill) => {
    const count = base + (extra > 0 ? 1 : 0);
    extra -= 1;
    return { theme: skill.examTheme!, skillId: skill.id, count };
  });
}

/** Highest passed level, or null if none. */
export function currentLevel(passed: Iterable<number>): Level | null {
  const ids = new Set(passed);
  return [...LEVELS].reverse().find((level) => ids.has(level.id)) ?? null;
}

/** The first level above `current` (or the first level overall). */
export function nextLevel(current: Level | null): Level | null {
  if (!current) return LEVELS[0];
  return LEVELS.find((level) => level.id > current.id) ?? null;
}
