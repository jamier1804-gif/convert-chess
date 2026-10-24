import { FREE_LESSONS_PER_TIER } from '$lib/courses/entitlements';
import type { ExamPositionResult } from '$lib/exam';
import { LEVELS, levelById, skillById, type Level, type LevelSkill } from '$lib/levels';
import { journeyPathHref } from './pathView';
import { tierForElo } from './rating';

/**
 * Turns a finished Endgame Rating Test's positions and results into what
 * both the rating-test result screen and the homepage result card show:
 * the techniques missed most, the collapsed per-technique breakdown, and
 * the one free lesson to recommend next. Shared so the two screens can
 * never disagree.
 */

export interface RatingTestRow {
  skillId: string;
  name: string;
  tier: string;
  passed: boolean;
}

export interface RatingTestBreakdownItem { name: string; tier: string; solved: number; total: number }

export interface RatingTestSummary {
  solved: number;
  total: number;
  /** Techniques missed most (harder tier first on a tie), names, at most two. */
  gaps: string[];
  /** One line per technique, in the order first seen. */
  breakdown: RatingTestBreakdownItem[];
  recommendedTier: Level | null;
  recommendedSkill: LevelSkill | null;
  /** Always a free lesson (or the path view, if nothing graded yet). */
  recommendedHref: string;
}

/** `courseId:lessonId` for every lesson a free account can open. */
const freeLessonKeysByTier = new Set(
  LEVELS.flatMap((level) =>
    level.skills.flatMap((skill) => skill.lessons).slice(0, FREE_LESSONS_PER_TIER).map((lesson) => `${lesson.courseId}:${lesson.lessonId}`),
  ),
);

/** One row per graded position; ungraded positions (a test cut short) are skipped. */
export function ratingTestRows(
  positions: readonly { skillId: string }[],
  results: readonly (ExamPositionResult | null | undefined)[],
): RatingTestRow[] {
  return positions.flatMap((position, i) => {
    const result = results[i];
    if (!result) return [];
    const found = skillById(position.skillId);
    return [{ skillId: position.skillId, name: found?.skill.name ?? position.skillId, tier: found?.level.label ?? '', passed: result.passed }];
  });
}

/** Turns a tier label ("1600", "2000+") into its leading number; non-numeric or empty -> 0. */
export function tierLabelToNumber(label: string): number {
  return parseInt(label, 10) || 0;
}

/** Missed techniques, most-missed first (harder tier first on a tie), as skill ids. */
function gapSkillIds(rows: readonly RatingTestRow[]): string[] {
  return Object.values(
    rows.filter((row) => !row.passed).reduce((acc, row) => {
      const entry = (acc[row.skillId] ??= { id: row.skillId, misses: 0, tier: tierLabelToNumber(row.tier) });
      entry.misses += 1;
      return acc;
    }, {} as Record<string, { id: string; misses: number; tier: number }>),
  )
    .sort((a, b) => b.misses - a.misses || b.tier - a.tier)
    .map((gap) => gap.id);
}

function breakdownFromRows(rows: readonly RatingTestRow[]): RatingTestBreakdownItem[] {
  return rows.reduce((list, row) => {
    const item = list.find((entry) => entry.name === row.name);
    if (item) { item.total += 1; if (row.passed) item.solved += 1; }
    else list.push({ name: row.name, tier: row.tier, solved: row.passed ? 1 : 0, total: 1 });
    return list;
  }, [] as RatingTestBreakdownItem[]);
}

/**
 * The biggest gap with a free lesson (the first FREE_LESSONS_PER_TIER
 * lessons of each tier), else the rated tier's first lesson, which is
 * always free — so the recommendation can never land on a Premium wall.
 */
function recommendedLesson(rating: number | null, gapSkills: readonly string[]): { tier: Level | null; skill: LevelSkill | null; href: string } {
  const tier = rating !== null ? levelById(tierForElo(rating)) : null;
  const freeGapSkill = gapSkills.map((id) => skillById(id)?.skill).find((skill) => {
    const lesson = skill?.lessons[0];
    return !!lesson && freeLessonKeysByTier.has(`${lesson.courseId}:${lesson.lessonId}`);
  }) ?? null;
  const skill = freeGapSkill ?? tier?.skills[0] ?? null;
  const lesson = skill?.lessons[0];
  const href = lesson ? `/courses/${lesson.courseId}/${lesson.lessonId}/learn` : journeyPathHref(tier?.id ?? null);
  return { tier, skill, href };
}

export function summarizeRatingTest(params: {
  positions: readonly { skillId: string }[];
  results: readonly (ExamPositionResult | null | undefined)[];
  rating: number | null;
}): RatingTestSummary {
  const rows = ratingTestRows(params.positions, params.results);
  const gapSkills = gapSkillIds(rows);
  const gaps = gapSkills.slice(0, 2).map((id) => skillById(id)?.skill.name ?? id);
  const { tier, skill, href } = recommendedLesson(params.rating, gapSkills);
  return {
    solved: rows.filter((row) => row.passed).length,
    total: rows.length,
    gaps,
    breakdown: breakdownFromRows(rows),
    recommendedTier: tier,
    recommendedSkill: skill,
    recommendedHref: href,
  };
}
