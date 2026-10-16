import type { EndgameCategory } from '$lib/endgame/categories';
import { EXAM_PASS_MARK, EXAM_SIZE, LEVELS, type LevelId } from '$lib/levels';
import { MIN_PATTERN } from '$lib/publicScan/signals';
import { recommendedStartLevel } from '$lib/journey/startLevel';
import type { FailReason, PassReason } from '$lib/practice/finish';
import type { PracticeThemeId } from '$lib/practice/themes';

/**
 * Level exams: pure scoring, position picking and placement logic. The
 * server owns the exam record; this module only computes from it.
 */

export type ExamPositionResult =
  | { passed: true; reason: PassReason; userMoves: number }
  | { passed: false; reason: FailReason | 'resigned'; userMoves: number; played?: string; alternatives?: string[] };

export interface ExamScore {
  graded: number;
  score: number;
  total: number;
  complete: boolean;
  /** Only meaningful once complete. */
  passed: boolean;
  perfect: boolean;
  /** Passing is still possible with the positions left. */
  stillPassable: boolean;
}

export function scoreExam(results: readonly (ExamPositionResult | null | undefined)[], total = EXAM_SIZE): ExamScore {
  const graded = results.filter(Boolean).length;
  const score = results.filter((result) => result?.passed).length;
  const complete = graded >= total;
  return {
    graded,
    score,
    total,
    complete,
    passed: complete && score >= EXAM_PASS_MARK,
    perfect: complete && score === total,
    stillPassable: score + (total - graded) >= EXAM_PASS_MARK,
  };
}

export interface SkillScore { skillId: string; passed: number; total: number }

/** Per-skill tally, in the order skills first appear. */
export function skillBreakdown(
  positions: readonly { skillId: string }[],
  results: readonly (ExamPositionResult | null | undefined)[],
): SkillScore[] {
  const bySkill = new Map<string, SkillScore>();
  positions.forEach((position, index) => {
    const entry = bySkill.get(position.skillId) ?? { skillId: position.skillId, passed: 0, total: 0 };
    entry.total += 1;
    if (results[index]?.passed) entry.passed += 1;
    bySkill.set(position.skillId, entry);
  });
  return [...bySkill.values()];
}

export interface PoolPosition { id: string; theme: PracticeThemeId }
export interface PlannedSlot { theme: PracticeThemeId; skillId: string; count: number }
export interface PickedPosition { id: string; theme: PracticeThemeId; skillId: string }

export class NotEnoughPositionsError extends Error {}

function shuffled<T>(values: readonly T[], random: () => number): T[] {
  const out = [...values];
  for (let index = out.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [out[index], out[swap]] = [out[swap], out[index]];
  }
  return out;
}

/**
 * Choose an exam's positions: the planned count per skill, preferring
 * positions the player hasn't seen recently (so a retry uses different
 * positions), then shuffled so skills are interleaved.
 */
export function pickExamPositions(
  pool: readonly PoolPosition[],
  plan: readonly PlannedSlot[],
  recentlySeen: ReadonlySet<string>,
  random: () => number = Math.random,
): PickedPosition[] {
  const picked: PickedPosition[] = [];
  for (const slot of plan) {
    const candidates = shuffled(pool.filter((position) => position.theme === slot.theme), random);
    if (candidates.length < slot.count) {
      throw new NotEnoughPositionsError(`${slot.theme}: need ${slot.count}, have ${candidates.length}`);
    }
    const fresh = candidates.filter((position) => !recentlySeen.has(position.id));
    const seen = candidates.filter((position) => recentlySeen.has(position.id));
    picked.push(...[...fresh, ...seen].slice(0, slot.count).map((position) => ({ ...position, skillId: slot.skillId })));
  }
  return shuffled(picked, random);
}

/** Which ladder level a scan category belongs to. */
export const LEVEL_FOR_CATEGORY: Partial<Record<EndgameCategory, LevelId>> = {
  pawn: 1200,
  queen: 1400,
  rook: 1600,
  minor: 1800,
};

export interface Placement {
  /** Where to start; null when there's neither a rating nor a pattern. */
  level: LevelId | null;
  /** `pattern`: repeated slips in one kind of endgame. `rating`: the ladder rung at their rating. */
  reason: 'pattern' | 'rating' | 'none';
  /** The kind of endgame that went wrong repeatedly, if any. */
  category: EndgameCategory | null;
  missed: number;
  /** The ladder rung at or below their rating. */
  ratingLevel: LevelId | null;
}

/**
 * The starting level for a rating, or null without one. Same rule as the
 * journey's onboarding, so it never points at a level with no lessons yet.
 */
export function levelForRating(rating: number | null | undefined): LevelId | null {
  if (!rating || !Number.isFinite(rating)) return null;
  return recommendedStartLevel(rating);
}

/**
 * Placement suggestion from a scan. Start at the rung matching the player's
 * rating, and only go lower when one kind of endgame went wrong at least
 * MIN_PATTERN times. A single slip (or a time scramble, which the scan leaves
 * out) never drags a strong player down. The scan only suggests; only an
 * exam awards a level.
 */
export function placementFor(
  breakdown: readonly { category: EndgameCategory; missed: number }[],
  rating: number | null | undefined,
): Placement {
  const ratingLevel = levelForRating(rating);
  const patterns = breakdown
    .filter((entry) => entry.missed >= MIN_PATTERN && LEVEL_FOR_CATEGORY[entry.category] !== undefined)
    .map((entry) => ({ ...entry, level: LEVEL_FOR_CATEGORY[entry.category]! }))
    .sort((a, b) => a.level - b.level || b.missed - a.missed);
  const pattern = patterns[0] ?? null;
  if (pattern && (ratingLevel === null || pattern.level <= ratingLevel)) {
    return { level: pattern.level, reason: 'pattern', category: pattern.category, missed: pattern.missed, ratingLevel };
  }
  if (ratingLevel !== null) {
    return { level: ratingLevel, reason: 'rating', category: pattern?.category ?? null, missed: pattern?.missed ?? 0, ratingLevel };
  }
  return { level: null, reason: 'none', category: null, missed: 0, ratingLevel: null };
}

/** The exam to offer for a recommended level: that one if live, else the nearest live one. */
export function examToOffer(recommended: LevelId | null): LevelId | null {
  const live = LEVELS.filter((level) => level.examLive);
  if (!live.length) return null;
  if (recommended === null) return live[0].id;
  const exact = live.find((level) => level.id === recommended);
  if (exact) return exact.id;
  return [...live].sort((a, b) => Math.abs(a.id - recommended) - Math.abs(b.id - recommended))[0].id;
}
