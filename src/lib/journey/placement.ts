import { levelById, levelsWithContent, type Level, type LevelId } from '$lib/levels';
import type { PracticeThemeId } from '$lib/practice/themes';

/**
 * The optional placement check: a few validated, server-graded positions
 * from two neighbouring levels around the suggested start. It recommends a
 * starting chapter; it never awards a level or claims to measure a rating.
 */

export const PLACEMENT_PER_LEVEL = 3;
/** Positions solved out of PLACEMENT_PER_LEVEL that count as "comfortable". */
export const PLACEMENT_COMFORTABLE = 2;

/** The two levels to test: the suggestion and the one above (or below, at the top). */
export function placementLevels(suggested: LevelId): [Level, Level] {
  const levels = levelsWithContent().filter((level) => level.examLive);
  let i = levels.findIndex((level) => level.id >= suggested);
  if (i < 0) i = levels.length - 1;
  if (i >= levels.length - 1) i = levels.length - 2;
  return [levels[i], levels[i + 1]];
}

/** PLACEMENT_PER_LEVEL positions per level, spread over its examined skills. */
export function placementPlan(levels: readonly Level[], random: () => number = Math.random): { theme: PracticeThemeId; skillId: string; count: number }[] {
  return levels.flatMap((level) => {
    const skills = level.skills.filter((skill) => skill.examTheme)
      .map((skill) => ({ skill, key: random() }))
      .sort((a, b) => a.key - b.key)
      .map(({ skill }) => skill);
    const slots = new Map<string, { theme: PracticeThemeId; skillId: string; count: number }>();
    for (let n = 0; n < PLACEMENT_PER_LEVEL; n++) {
      const skill = skills[n % skills.length];
      const slot = slots.get(skill.id) ?? { theme: skill.examTheme!, skillId: skill.id, count: 0 };
      slot.count += 1;
      slots.set(skill.id, slot);
    }
    return [...slots.values()];
  });
}

export interface PlacementLevelResult { level: LevelId; passed: number; total: number }

export interface PlacementOutcome {
  recommended: LevelId;
  /** One line explaining the recommendation, in plain words. */
  reason: string;
}

const comfortable = (result: PlacementLevelResult) =>
  result.total > 0 && result.passed / result.total >= PLACEMENT_COMFORTABLE / PLACEMENT_PER_LEVEL;

/**
 * Recommend a starting chapter from per-level results (lower level first).
 * Comfortable at both: start above them. Comfortable at the lower only:
 * start at the upper. Neither: step down for the fundamentals.
 */
export function placementOutcome(results: readonly PlacementLevelResult[]): PlacementOutcome {
  const content = levelsWithContent();
  const [lower, upper] = [...results].sort((a, b) => a.level - b.level);
  const name = (id: LevelId) => levelById(id)?.name.toLowerCase() ?? '';
  const above = (id: LevelId) => content.find((level) => level.id > id)?.id ?? null;
  const below = (id: LevelId) => [...content].reverse().find((level) => level.id < id)?.id ?? null;

  if (comfortable(lower) && comfortable(upper)) {
    const next = above(upper.level);
    return next
      ? { recommended: next, reason: `You handled ${name(lower.level)} and ${name(upper.level)} confidently. Let’s push on.` }
      : { recommended: upper.level, reason: `You handled the hardest positions we have. Try the Level ${levelById(upper.level)?.label} exam when you’re ready.` };
  }
  if (comfortable(lower)) {
    return { recommended: upper.level, reason: `You handled ${name(lower.level)} confidently. Let’s sharpen ${name(upper.level)}.` };
  }
  if (comfortable(upper)) {
    return { recommended: lower.level, reason: `Strong on ${name(upper.level)}, but ${name(lower.level)} had gaps. Let’s close them first.` };
  }
  const step = below(lower.level);
  return step
    ? { recommended: step, reason: `These were tough. Let’s build the foundations in ${name(step)} first.` }
    : { recommended: lower.level, reason: `Let’s start with the fundamentals in ${name(lower.level)}.` };
}
