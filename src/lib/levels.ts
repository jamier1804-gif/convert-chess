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

/** The piece drawn on a skill's journey node. */
export type SkillGlyph = 'K' | 'Q' | 'R' | 'P';

export interface LevelSkill {
  id: string;
  name: string;
  /** Piece shown on the skill's node in the Endgame Journey. */
  glyph: SkillGlyph;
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
  /** One friendly line under the chapter heading in the Endgame Journey. */
  tagline: string;
  /** Public-facing name for the chapter-ending level challenge. */
  challengeName?: string;
  /** The exam's one-line challenge, e.g. "Prove your rook endgame technique." */
  examPitch: string;
  skills: LevelSkill[];
  /** The level's exam can be taken now. Otherwise it shows as coming soon. */
  examLive: boolean;
}

/** Every exam is this many positions. */
export const EXAM_SIZE = 10;
/** Positions needed to pass. A full score earns the perfect (gold) mark. */
export const EXAM_PASS_MARK = 8;

export const LEVEL_DISCLAIMER =
  'ConvertChess ELO stages are curriculum milestones, not an official FIDE, Lichess or Chess.com rating.';

const lesson = (courseId: string, lessonId: string): LessonRef => ({ courseId, lessonId });

export const LEVELS: readonly Level[] = [
  {
    id: 1000,
    label: '1000',
    name: 'Essential mates',
    summary: 'Checkmate with a queen or a rook, and finish the job without stalemating.',
    tagline: 'Finish off a lone king cleanly, every time.',
    challengeName: 'The Checkmate Challenge',
    examPitch: 'Prove you can finish off a lone king.',
    skills: [
      { id: 'queen-mate', name: 'Queen checkmate', glyph: 'Q', lessons: [lesson('basic-checkmates', 'queen-shrink-the-box')], examTheme: 'queen-mate' },
      { id: 'rook-mate', name: 'Rook checkmate', glyph: 'R', lessons: [lesson('basic-checkmates', 'rook-build-the-barrier')], examTheme: 'rook-mate' },
      {
        id: 'ladder-mates',
        name: 'Ladder mates', glyph: 'R',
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
    tagline: 'Count races, win the opposition, and walk a pawn home.',
    challengeName: 'The Pawn Challenge',
    examPitch: 'Prove your king and pawn fundamentals.',
    skills: [
      { id: 'square', name: 'Rule of the square', glyph: 'P', lessons: [lesson('pawn-endgame-fundamentals', 'rule-of-the-square-box')], examTheme: 'square' },
      {
        id: 'opposition',
        name: 'Opposition', glyph: 'K',
        lessons: [lesson('pawn-endgame-fundamentals', 'opposition-white-to-move'), lesson('pawn-endgame-fundamentals', 'distant-opposition-1')],
        examTheme: 'opposition',
      },
      {
        id: 'passed-pawns',
        name: 'Passed pawns', glyph: 'P',
        lessons: [lesson('pawn-endgame-fundamentals', 'promoting-passed-pawn-1'), lesson('pawn-endgame-fundamentals', 'creating-passed-pawn-1')],
        examTheme: 'passed-pawn',
      },
      { id: 'pawn-race', name: 'Pawn races', glyph: 'P', lessons: [lesson('pawn-endgame-fundamentals', 'pawn-race-1')], examTheme: 'pawn-race' },
    ],
    examLive: true,
  },
  {
    id: 1400,
    label: '1400',
    name: 'Winning and drawing technique',
    summary: 'Harder pawn endings, active king play, the classic draws, and queen against pawn.',
    tagline: 'Win tricky pawn endings and save difficult positions.',
    challengeName: 'The Technique Challenge',
    examPitch: 'Prove you can win, and save, the tricky pawn endings.',
    skills: [
      {
        id: 'kp-draws',
        name: 'King and pawn draws', glyph: 'K',
        lessons: [
          lesson('advanced-pawn-endgames', 'pawn-draws-1'),
          lesson('advanced-pawn-endgames', 'rook-pawn-draws-1'),
          lesson('advanced-pawn-endgames', 'king-sixth-1'),
        ],
        examTheme: 'kp-draw',
      },
      {
        id: 'king-manoeuvres',
        name: 'King manoeuvres', glyph: 'K',
        lessons: [
          lesson('advanced-pawn-endgames', 'outflank-round-1'),
          lesson('advanced-pawn-endgames', 'shoulder-check-1'),
          lesson('advanced-pawn-endgames', 'triangulation-tempo-1'),
        ],
        examTheme: 'king-manoeuvre',
      },
      {
        id: 'pawn-play',
        name: 'Breakthroughs and passers', glyph: 'P',
        lessons: [
          lesson('pawn-endgame-fundamentals', 'pawn-breakthroughs'),
          lesson('advanced-pawn-endgames', 'connected-pawns-1'),
          lesson('advanced-pawn-endgames', 'outside-passer-1'),
          lesson('advanced-pawn-endgames', 'reti-1'),
        ],
        examTheme: 'pawn-majority',
      },
      { id: 'queen-vs-pawn', name: 'Queen against pawn', glyph: 'Q', lessons: [lesson('queen-vs-pawn-endgames', 'queen-pawn-1')], examTheme: 'queen-vs-pawn' },
    ],
    examLive: true,
  },
  {
    id: 1600,
    label: '1600',
    name: 'Rook endgame mastery',
    summary: 'Win the Lucena, hold the Philidor, and keep your rook active.',
    tagline: 'The two positions every rook ending comes back to.',
    challengeName: 'The Rook Challenge',
    examPitch: 'Prove your rook endgame technique.',
    skills: [
      { id: 'lucena', name: 'Lucena: building the bridge', glyph: 'R', lessons: [lesson('rook-endgames', 'rook-lucena-1')], examTheme: 'lucena' },
      { id: 'philidor', name: 'Philidor: the third-rank defence', glyph: 'R', lessons: [lesson('rook-endgames', 'rook-philidor-1')], examTheme: 'philidor' },
      {
        id: 'rook-activity',
        name: 'Rook activity', glyph: 'R',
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
    tagline: 'Precise king play and the exceptions that save half a point.',
    challengeName: 'The Precision Challenge',
    examPitch: 'Prove your precision in advanced endings.',
    skills: [
      { id: 'corresponding-squares', name: 'Corresponding squares', glyph: 'K', lessons: [lesson('advanced-pawn-endgames', 'corresponding-squares-1')], examTheme: 'corresponding-squares' },
      {
        id: 'queen-vs-pawn-draws',
        name: 'Queen against rook and bishop pawns', glyph: 'Q',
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
    tagline: 'Expert technique is being built. Clear Level 1800 in the meantime.',
    challengeName: 'The Expert Challenge',
    examPitch: 'Prove expert technique.',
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

/** Levels that have real lessons. A level without skills is shown as "being built". */
export function levelsWithContent(): Level[] {
  return LEVELS.filter((level) => level.skills.length > 0);
}

/** The most advanced level with real content (never an empty chapter). */
export function topContentLevel(): Level {
  const withContent = levelsWithContent();
  return withContent[withContent.length - 1];
}

export function skillById(skillId: string): { level: Level; skill: LevelSkill } | null {
  for (const level of LEVELS) {
    const skill = level.skills.find((candidate) => candidate.id === skillId);
    if (skill) return { level, skill };
  }
  return null;
}

/** The skill (and level) a lesson belongs to in the journey. */
export function skillForLesson(courseId: string, lessonId: string): { level: Level; skill: LevelSkill } | null {
  for (const level of LEVELS) {
    const skill = level.skills.find((candidate) => candidate.lessons.some((ref) => ref.courseId === courseId && ref.lessonId === lessonId));
    if (skill) return { level, skill };
  }
  return null;
}
