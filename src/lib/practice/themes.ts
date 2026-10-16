import type { PracticeGoal } from './finish';

/**
 * A practice theme is one family of generated positions (one `theme` value in
 * practice_positions) plus the lesson that teaches it.
 */
export interface PracticeTheme {
  id: PracticeThemeId;
  name: string;
  /** What the learner must achieve. */
  goal: PracticeGoal;
  /** Ladder level whose exam uses these positions. */
  level: number;
  courseId: string;
  lessonId: string;
  /** One line shown before a play-out starts. */
  brief: string;
}

export type PracticeThemeId = 'lucena' | 'philidor';

export const PRACTICE_THEMES: Record<PracticeThemeId, PracticeTheme> = {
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
};

export function isPracticeThemeId(value: unknown): value is PracticeThemeId {
  return typeof value === 'string' && Object.hasOwn(PRACTICE_THEMES, value);
}

export function themeForLesson(courseId: string, lessonId: string): PracticeTheme | null {
  return Object.values(PRACTICE_THEMES).find(
    (theme) => theme.courseId === courseId && theme.lessonId === lessonId,
  ) ?? null;
}
