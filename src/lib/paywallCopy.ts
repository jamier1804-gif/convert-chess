import { LESSON_COUNTS } from '$lib/lessonCounts';

export const ENDGAME_LESSON_COUNT = LESSON_COUNTS.total;

export const PREMIUM_BENEFITS = [
  'Unlimited rating tests, Mastery Tests and Arcade runs',
  `All ${ENDGAME_LESSON_COUNT} lessons up to 2000+ (${LESSON_COUNTS.free} free, ${LESSON_COUNTS.premium} Premium)`,
  'Training built from the endgames you lose in your own games',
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
