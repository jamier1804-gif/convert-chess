import type { PracticeGoal } from './finish';

/**
 * A practice theme is one family of generated positions (one `theme` value in
 * practice_positions) plus the lesson that teaches it.
 */
export interface PracticeTheme {
  id: PracticeThemeId;
  name: string;
  /**
   * What the learner must achieve. A theme can mix winning and drawing
   * positions: rows stored with expected_result 'draw' are always played as
   * 'draw', and the rest use this goal (see goalFor).
   */
  goal: PracticeGoal;
  /** Ladder level whose exam uses these positions. */
  level: number;
  courseId: string;
  lessonId: string;
  /** One line shown before a play-out starts. */
  brief: string;
}

export type PracticeThemeId =
  | 'queen-mate' | 'rook-mate' | 'ladder-mate'
  | 'square' | 'opposition' | 'passed-pawn' | 'pawn-race'
  | 'kp-draw' | 'king-manoeuvre' | 'pawn-majority' | 'queen-vs-pawn'
  | 'corresponding-squares' | 'queen-vs-pawn-draw'
  | 'lucena' | 'philidor' | 'rook-activity'
  | 'bn-mate' | 'queen-vs-rook' | 'vancura';

const MATE_BRIEF = 'Checkmate their king. Don’t stalemate it, and don’t leave a piece hanging.';

export const PRACTICE_THEMES: Record<PracticeThemeId, PracticeTheme> = {
  'queen-mate': {
    id: 'queen-mate',
    name: 'Queen checkmate',
    goal: 'mate',
    level: 1000,
    courseId: 'basic-checkmates',
    lessonId: 'queen-shrink-the-box',
    brief: MATE_BRIEF,
  },
  'rook-mate': {
    id: 'rook-mate',
    name: 'Rook checkmate',
    goal: 'mate',
    level: 1000,
    courseId: 'basic-checkmates',
    lessonId: 'rook-build-the-barrier',
    brief: MATE_BRIEF,
  },
  'ladder-mate': {
    id: 'ladder-mate',
    name: 'Ladder mate',
    goal: 'mate',
    level: 1000,
    courseId: 'basic-checkmates',
    lessonId: 'two-rook-ladder',
    brief: MATE_BRIEF,
  },
  square: {
    id: 'square',
    name: 'Rule of the square',
    goal: 'promote',
    level: 1200,
    courseId: 'pawn-endgame-fundamentals',
    lessonId: 'rule-of-the-square-box',
    brief: 'Count the square: race the pawn home, or get your king inside the square in time.',
  },
  opposition: {
    id: 'opposition',
    name: 'Opposition',
    goal: 'promote',
    level: 1200,
    courseId: 'pawn-endgame-fundamentals',
    lessonId: 'opposition-white-to-move',
    brief: 'Take the opposition: win by promoting, or hold the draw in front of the pawn.',
  },
  'passed-pawn': {
    id: 'passed-pawn',
    name: 'Passed pawns',
    goal: 'promote',
    level: 1200,
    courseId: 'pawn-endgame-fundamentals',
    lessonId: 'promoting-passed-pawn-1',
    brief: 'Make a passed pawn and walk it home without letting the win slip.',
  },
  'pawn-race': {
    id: 'pawn-race',
    name: 'Pawn race',
    goal: 'promote',
    level: 1200,
    courseId: 'pawn-endgame-fundamentals',
    lessonId: 'pawn-race-1',
    brief: 'Count the race: promote first and keep the win, or make sure it ends in a draw.',
  },
  'kp-draw': {
    id: 'kp-draw',
    name: 'King and pawn draws',
    goal: 'promote',
    level: 1400,
    courseId: 'advanced-pawn-endgames',
    lessonId: 'pawn-draws-1',
    brief: 'Know the drawn ones: hold the draw in front of the pawn, or win when your king leads the way.',
  },
  'king-manoeuvre': {
    id: 'king-manoeuvre',
    name: 'King manoeuvres',
    goal: 'promote',
    level: 1400,
    courseId: 'advanced-pawn-endgames',
    lessonId: 'outflank-round-1',
    brief: 'Outflank, shoulder or triangulate: the king does the work here.',
  },
  'pawn-majority': {
    id: 'pawn-majority',
    name: 'Pawn majorities',
    goal: 'promote',
    level: 1400,
    courseId: 'advanced-pawn-endgames',
    lessonId: 'outside-passer-1',
    brief: 'Use the extra pawn: decoy their king, then cash in.',
  },
  'queen-vs-pawn': {
    id: 'queen-vs-pawn',
    name: 'Queen against pawn',
    goal: 'win-pawn',
    level: 1400,
    courseId: 'queen-vs-pawn-endgames',
    lessonId: 'queen-pawn-1',
    brief: 'Stop the pawn: force their king in front of it, bring your king closer, and win the pawn.',
  },
  'corresponding-squares': {
    id: 'corresponding-squares',
    name: 'Corresponding squares',
    goal: 'promote',
    level: 1800,
    courseId: 'advanced-pawn-endgames',
    lessonId: 'corresponding-squares-1',
    brief: 'Only one or two king moves keep it here. Work out which squares answer which.',
  },
  'queen-vs-pawn-draw': {
    id: 'queen-vs-pawn-draw',
    name: 'Queen against rook and bishop pawns',
    goal: 'win-pawn',
    level: 1800,
    courseId: 'queen-vs-pawn-endgames',
    lessonId: 'queen-rook-pawn-1',
    brief: 'Rook and bishop pawns on the seventh can draw against a queen. Hold it, or win when your king is close enough.',
  },
  lucena: {
    id: 'lucena',
    name: 'Lucena',
    goal: 'win',
    level: 1600,
    courseId: 'rook-endgames',
    lessonId: 'rook-lucena-1',
    brief: 'Win it. Promote the pawn, or win their rook, without letting the win slip.',
  },
  philidor: {
    id: 'philidor',
    name: 'Philidor',
    goal: 'draw',
    level: 1600,
    courseId: 'rook-endgames',
    lessonId: 'rook-philidor-1',
    brief: 'Hold the draw. Keep the defence together until the attack runs out.',
  },
  'rook-activity': {
    id: 'rook-activity',
    name: 'Rook activity',
    goal: 'win',
    level: 1600,
    courseId: 'rook-endgames',
    lessonId: 'rook-passive-1',
    brief: 'Use your rook actively: win it if the pawn’s file allows, or hold the draw if it doesn’t.',
  },
  'bn-mate': {
    id: 'bn-mate',
    name: 'Bishop and knight mate',
    goal: 'mate',
    level: 2000,
    courseId: 'expert-endgames',
    lessonId: 'bn-mate-1',
    brief: 'Mate with bishop and knight, in a corner your bishop controls. Don’t stalemate, and don’t leave a piece hanging.',
  },
  'queen-vs-rook': {
    id: 'queen-vs-rook',
    name: 'Queen against rook',
    goal: 'win',
    level: 2000,
    courseId: 'expert-endgames',
    lessonId: 'qvr-1',
    brief: 'Win their rook, or mate. Watch out for skewers, forks and stalemate tricks.',
  },
  vancura: {
    id: 'vancura',
    name: 'Rook-ending defence',
    goal: 'draw',
    level: 2000,
    courseId: 'expert-endgames',
    lessonId: 'vancura-1',
    brief: 'Hold the draw. Attack a rook’s pawn from the side; otherwise, king to the short side and check from the long side.',
  },
};

export function isPracticeThemeId(value: unknown): value is PracticeThemeId {
  return typeof value === 'string' && Object.hasOwn(PRACTICE_THEMES, value);
}

export function themeForLesson(courseId: string, lessonId: string): PracticeTheme | null {
  return Object.values(PRACTICE_THEMES).find(
    (theme) => theme.courseId === courseId && theme.lessonId === lessonId,
  ) ?? null;
}

/** The goal a stored position is played with. */
export function goalFor(theme: PracticeThemeId, expectedResult: 'win' | 'draw'): PracticeGoal {
  const goal = PRACTICE_THEMES[theme].goal;
  if (expectedResult === 'draw') return 'draw';
  return goal === 'draw' ? 'win' : goal;
}
