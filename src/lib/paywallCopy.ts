import { COURSE_COUNTS, LESSON_EXAMPLE_TOTAL } from '$lib/lessonCounts';

export const ENDGAME_LESSON_COUNT = LESSON_EXAMPLE_TOTAL;

export const PREMIUM_BENEFITS = [
  `All ${COURSE_COUNTS.total} courses: Lucena, Philidor, the Opposition and every technique to 2000+`,
  `${ENDGAME_LESSON_COUNT} lessons, and unlimited Convert It, Hold the Draw, Safe or Blunder and Puzzles`,
  'Unlimited Mastery Tests and rating tests',
  'Every position and answer checked against an endgame tablebase',
] as const;

const PRACTICE_MODE_LABEL: Record<string, string> = {
  'safe-or-blunder': 'Safe or Blunder',
  countdown: 'Endgame Puzzle Rush',
  'mate-rush': 'Mate Rush',
  'convert-it': 'Convert It',
  'hold-the-draw': 'Hold the Draw',
};

export function practiceModeName(endpoint: string): string | null {
  if (endpoint === 'practice_run:lucena') return 'Lucena practice';
  if (!endpoint.startsWith('arcade_run:')) return null;
  const mode = endpoint.slice('arcade_run:'.length);
  return PRACTICE_MODE_LABEL[mode] ?? mode;
}

export function approximateRemainingTime(resetAt: string | null, now = Date.now()): string | null {
  if (!resetAt) return null;
  const remainingMs = Date.parse(resetAt) - now;
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) return 'a few moments';

  const minutes = Math.ceil(remainingMs / 60_000);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'}`;

  const hours = Math.ceil(remainingMs / 3_600_000);
  if (hours < 48) return `${hours} hour${hours === 1 ? '' : 's'}`;

  const days = Math.ceil(hours / 24);
  return `${days} day${days === 1 ? '' : 's'}`;
}
