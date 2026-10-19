import { LEVELS, type LevelId } from '$lib/levels';
import { STREAK_BADGE_DAYS } from './rewards';

/**
 * Journey achievements: a small set, each for something demonstrated.
 * Level badges come only from passed exams (server-graded), never from a
 * rating or skipped chapters. Once earned they stay earned: they read the
 * permanent pass record, not current skill form.
 */

export interface LevelRecord { level: number; passed: boolean; perfect: boolean; firstPassedAt?: string | null }

export interface JourneyAchievement {
  id: string;
  name: string;
  description: string;
  kind: 'level' | 'milestone';
  earned: boolean;
  /** Level badges only. */
  level?: LevelId;
  earnedAt?: string | null;
}

export function journeyAchievements(levels: readonly LevelRecord[], longestStreak: number): JourneyAchievement[] {
  const byLevel = new Map(levels.map((row) => [row.level, row]));
  const examLevels = LEVELS.filter((level) => level.examLive);
  const badges: JourneyAchievement[] = examLevels.map((level) => {
    const row = byLevel.get(level.id);
    return {
      id: `level-${level.id}`,
      name: level.challengeName ?? `${level.label} Final Challenge`,
      description: `Pass the ${level.label} Elo Final Challenge · ${level.name}`,
      kind: 'level',
      level: level.id,
      earned: !!row?.passed,
      earnedAt: row?.passed ? row.firstPassedAt ?? null : null,
    };
  });
  return [
    ...badges,
    {
      id: 'perfect-exam', name: 'Perfect score', description: 'Score 10 out of 10 in any Final Challenge.', kind: 'milestone',
      earned: levels.some((row) => row.perfect),
    },
    {
      id: 'streak-7', name: 'Seven-day streak', description: `Train ${STREAK_BADGE_DAYS} days in a row.`, kind: 'milestone',
      earned: longestStreak >= STREAK_BADGE_DAYS,
    },
    {
      id: 'all-levels', name: 'Endgame Master', description: 'Pass every Final Challenge.', kind: 'milestone',
      earned: examLevels.length > 0 && examLevels.every((level) => byLevel.get(level.id)?.passed),
    },
  ];
}
