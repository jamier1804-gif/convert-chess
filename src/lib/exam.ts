import type { EndgameCategory } from '$lib/endgame/categories';
import { EXAM_PASS_MARK, EXAM_SIZE, type LevelId } from '$lib/levels';
import { recommendedStartLevel } from '$lib/journey/startLevel';
import type { FailReason, PassReason } from '$lib/practice/finish';
import type { PracticeThemeId } from '$lib/practice/themes';

/**
 * Level exams: pure scoring, position picking and placement logic. The
 * server owns the exam record; this module only computes from it.
 */

// `safe` answers a safe-or-blunder round: whether the arrowed move kept the result.
export type ExamPositionResult =
  | { passed: true; reason: PassReason; userMoves: number; safe?: boolean }
  | { passed: false; reason: FailReason | 'resigned'; userMoves: number; played?: string; alternatives?: string[]; safe?: boolean };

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

export function scoreExam(
  results: readonly (ExamPositionResult | null | undefined)[],
  total = EXAM_SIZE,
  passMark = EXAM_PASS_MARK,
): ExamScore {
  const graded = results.filter(Boolean).length;
  const score = results.filter((result) => result?.passed).length;
  const complete = graded >= total;
  return {
    graded,
    score,
    total,
    complete,
    passed: complete && score >= passMark,
    perfect: complete && score === total,
    stillPassable: score + (total - graded) >= passMark,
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

/** A rating test was asked for in a subject that has no test content yet. */
export class SubjectNotRatedError extends Error {}

function shuffled<T>(values: readonly T[], random: () => number): T[] {
  const out = [...values];
  for (let index = out.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [out[index], out[swap]] = [out[swap], out[index]];
  }
  return out;
}

/**
 * Deal exactly these ids, in this order. A missing id is the same shortage
 * the themed picker reports. A repeated id is dealt once, at its first place.
 */
export function dealFixedIds<T extends { id: string }>(pool: readonly T[], ids: readonly string[]): T[] {
  const byId = new Map(pool.map((row) => [row.id, row]));
  const out: T[] = [];
  const seen = new Set<string>();
  const missing: string[] = [];
  for (const id of ids) {
    if (seen.has(id)) continue;
    const row = byId.get(id);
    if (!row) missing.push(id);
    else {
      seen.add(id);
      out.push(row);
    }
  }
  if (missing.length) throw new NotEnoughPositionsError(`fixed set is short by ${missing.length}`);
  return out;
}

/**
 * Choose an exam's positions: the planned count per skill, preferring
 * positions the player hasn't seen recently (so a retry uses different
 * positions), then shuffled so skills are interleaved (unless `interleave`
 * is false, which keeps the plan's order).
 */
export function pickExamPositions(
  pool: readonly PoolPosition[],
  plan: readonly PlannedSlot[],
  recentlySeen: ReadonlySet<string>,
  random: () => number = Math.random,
  interleave = true,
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
  return interleave ? shuffled(picked, random) : picked;
}

/**
 * The starting level for a rating, or null without one. Same rule as the
 * journey's onboarding, so it never points at a level with no lessons yet.
 */
export function levelForRating(rating: number | null | undefined): LevelId | null {
  if (!rating || !Number.isFinite(rating)) return null;
  return recommendedStartLevel(rating);
}

