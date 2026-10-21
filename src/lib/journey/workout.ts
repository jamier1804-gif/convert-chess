import { LEVELS, type Level, type LevelId, type LevelSkill } from '$lib/levels';
import type { PracticeThemeId } from '$lib/practice/themes';
import { skillStatus, type SkillEvidence } from './mastery';

/**
 * The Daily Endgame Workout: a short set of validated positions chosen
 * from the player's own graded history. Deterministic for a given day, so
 * the preview is exactly what gets played, and every pick has a reason.
 *
 * Spaced review, kept simple: a skill is due again after an interval that
 * grows with consecutive successes (1, 2, 4, 7, 14 days) and resets to one
 * day after a miss.
 */

export const WORKOUT_SIZE = 6;
export const WORKOUT_MINUTES = 5;
/** Most positions any one skill gets in a workout. */
const MAX_PER_SKILL = 2;
const REVIEW_INTERVALS = [1, 2, 4, 7, 14];
/** Mastered skills come back for a refresher at least this often. */
const REFRESH_DAYS = 14;

export type WorkoutReason = 'needs_review' | 'recent_misses' | 'due' | 'current_level' | 'refresher' | 'variety';

export const REASON_LABEL: Record<WorkoutReason, string> = {
  needs_review: 'Needs review',
  recent_misses: 'Recent misses',
  due: 'Due for review',
  current_level: 'Your current level',
  refresher: 'Keeping it sharp',
  variety: 'Something different',
};

const PRIORITY: Record<WorkoutReason, number> = {
  needs_review: 100, recent_misses: 80, due: 60, current_level: 50, refresher: 30, variety: 10,
};

export interface WorkoutPick {
  skillId: string;
  levelId: LevelId;
  theme: PracticeThemeId;
  count: number;
  reason: WorkoutReason;
}

export interface WorkoutPlan {
  picks: WorkoutPick[];
  total: number;
  /** e.g. [{ label: 'Rook endgames', count: 3 }] for the preview. */
  categories: { label: string; count: number }[];
}

const DAY_MS = 86_400_000;
const daysBetween = (fromIso: string, today: string) =>
  Math.floor((Date.parse(`${today}T12:00:00Z`) - Date.parse(fromIso)) / DAY_MS);

/** Next review date for a skill's history, as days from its last attempt. */
export function reviewIntervalDays(evidence: readonly SkillEvidence[]): number {
  const ordered = [...evidence].sort((a, b) => a.at.localeCompare(b.at));
  let run = 0;
  for (let i = ordered.length - 1; i >= 0 && ordered[i].passed; i--) run += 1;
  return run === 0 ? 1 : REVIEW_INTERVALS[Math.min(run, REVIEW_INTERVALS.length) - 1];
}

export function categoryLabel(level: Level, skill: LevelSkill): string {
  if (level.id === 1000 || skill.glyph === 'N') return 'Checkmates';
  if (skill.glyph === 'R') return 'Rook endgames';
  if (skill.glyph === 'Q') return 'Queen endgames';
  return 'Pawn endgames';
}

/** Small deterministic hash, so ties break the same way all day. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

export interface WorkoutInput {
  evidence: readonly SkillEvidence[];
  /** The chapter the player is working on. */
  focusLevel: LevelId;
  /** The player's local date, YYYY-MM-DD. */
  today: string;
}

export function planWorkout(input: WorkoutInput, levels: readonly Level[] = LEVELS): WorkoutPlan {
  const candidates: { level: Level; skill: LevelSkill; reason: WorkoutReason; score: number }[] = [];
  const focusIndex = levels.findIndex((level) => level.id === input.focusLevel);

  levels.forEach((level, index) => {
    for (const skill of level.skills) {
      if (!skill.examTheme) continue; // no validated positions to practise
      const evidence = input.evidence.filter((item) => item.skillId === skill.id);
      const status = skillStatus({ lessonsTotal: 0, lessonsDone: 0, measurable: true, evidence });
      const last = [...evidence].sort((a, b) => a.at.localeCompare(b.at)).at(-1);
      const recent = [...evidence].sort((a, b) => a.at.localeCompare(b.at)).slice(-5);
      const recentMisses = recent.filter((item) => !item.passed).length;
      const distance = index - focusIndex; // < 0 below the focus chapter

      let reason: WorkoutReason | null = null;
      if (status.state === 'needs_review') reason = 'needs_review';
      else if (recentMisses >= 2) reason = 'recent_misses';
      else if (last && daysBetween(last.at, input.today) >= reviewIntervalDays(evidence) && status.state !== 'mastered') reason = 'due';
      else if (distance === 0 && status.state !== 'mastered') reason = 'current_level';
      else if (status.state === 'mastered' && last && daysBetween(last.at, input.today) >= REFRESH_DAYS) reason = 'refresher';
      else if (distance === 0 || distance === -1 || (distance === 1 && evidence.length > 0)) reason = 'variety';

      // Strong players aren't sent back to basics unless the history says so.
      const belowFocus = distance < -1;
      if (!reason || (belowFocus && reason !== 'needs_review' && reason !== 'recent_misses')) continue;
      candidates.push({ level, skill, reason, score: PRIORITY[reason] + hash(`${input.today}:${skill.id}`) * 9 });
    }
  });

  candidates.sort((a, b) => b.score - a.score);
  // Urgent skills and the current chapter get two positions; everything else one.
  const picks: WorkoutPick[] = [];
  let total = 0;
  for (const candidate of candidates) {
    if (total >= WORKOUT_SIZE) break;
    const wanted = ['needs_review', 'recent_misses', 'current_level'].includes(candidate.reason) ? MAX_PER_SKILL : 1;
    const count = Math.min(wanted, WORKOUT_SIZE - total);
    picks.push({ skillId: candidate.skill.id, levelId: candidate.level.id, theme: candidate.skill.examTheme!, count, reason: candidate.reason });
    total += count;
  }

  const categories = new Map<string, number>();
  for (const pick of picks) {
    const level = levels.find((candidate) => candidate.id === pick.levelId)!;
    const skill = level.skills.find((candidate) => candidate.id === pick.skillId)!;
    const label = categoryLabel(level, skill);
    categories.set(label, (categories.get(label) ?? 0) + pick.count);
  }
  return {
    picks,
    total,
    categories: [...categories.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
  };
}

export type SkillVerdict = 'strong' | 'improving' | 'review';

export const VERDICT_LABEL: Record<SkillVerdict, string> = {
  strong: 'Strong',
  improving: 'Getting there',
  review: 'Review recommended',
};

/** One word per skill after a workout. */
export function verdictFor(passed: number, total: number): SkillVerdict {
  if (total > 0 && passed === total) return 'strong';
  return passed > 0 ? 'improving' : 'review';
}
