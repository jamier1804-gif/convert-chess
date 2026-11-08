import { FREE_LESSON_KEYS } from '$lib/lessonCounts';
import type { ExamPositionResult } from '$lib/exam';
import { LEVELS, levelById, skillById, type Level, type LevelSkill } from '$lib/levels';
import { journeyPathHref } from './pathView';
import { TACTICS_SKILL, tierForElo } from './rating';
import { eloGains, withMastered, type EstimateInputs } from './estimate';

/**
 * Turns a finished Endgame Rating Test's positions and results into what
 * both the rating-test result screen and the homepage result card show:
 * the techniques missed most, the collapsed per-technique breakdown, and
 * the one lesson that directly teaches the biggest miss. Shared so the two screens can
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
  /** One row per graded position, preserving test order. */
  rows: RatingTestRow[];
  /** Techniques missed most (harder tier first on a tie), names, at most two. */
  gaps: string[];
  /** One line per technique, in the order first seen. */
  breakdown: RatingTestBreakdownItem[];
  recommendedTier: Level | null;
  recommendedSkill: LevelSkill | null;
  recommendedCourseName: string | null;
  /** The first lesson for the biggest missed technique (or the path view). */
  recommendedHref: string;
  /** Whether a free player can open the recommendation (all published lessons have a preview). */
  recommendedIsFree: boolean;
  /**
   * What the one main button does. 'lesson' opens recommendedHref (a lesson
   * or the path). 'convert-it' happens only when every round was solved and no
   * free-in-full lesson fits: recommendedSkill is null and recommendedHref is
   * the Convert It link.
   */
  recommendedAction: 'lesson' | 'convert-it';
  /**
   * Why the recommended technique was missed, when the test shows it, e.g.
   * "You had Rook Checkmate won but didn't finish it in time." Low scorers
   * mostly had the win and didn't finish, so saying so frames the lesson as
   * the fix for something they nearly did, not a basic they don't know.
   */
  gapNote: string | null;
  /** Exact missed position to offer as the immediate post-result correction. */
  correctionIndex: number | null;
  correctionLabel: string | null;
}

const COURSE_NAMES: Record<string, string> = {
  'basic-checkmates': 'Essential Mates',
  'pawn-endgame-fundamentals': 'Pawn Endgame Fundamentals',
  'advanced-pawn-endgames': 'Advanced Pawn Endgames',
  'queen-vs-pawn-endgames': 'Queen vs. Pawn Endgames',
  'rook-endgames': 'Rook Endgames',
  'expert-endgames': 'Expert Endgames',
};


const freeLessonKeysByTier = FREE_LESSON_KEYS;

/** One row per graded position; ungraded positions (a test cut short) are skipped. */
export function ratingTestRows(
  positions: readonly { skillId: string }[],
  results: readonly (ExamPositionResult | null | undefined)[],
): RatingTestRow[] {
  return positions.flatMap((position, i) => {
    const result = results[i];
    if (!result) return [];
    const found = skillById(position.skillId);
    return [{ skillId: position.skillId, name: position.skillId === TACTICS_SKILL ? 'Tactics' : found?.skill.name ?? position.skillId, tier: found?.level.label ?? '', passed: result.passed }];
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

/**
 * The result card's one strength line: the hardest-tier technique the
 * player solved. Null when nothing was solved, so the card can omit the
 * line rather than praise a zero.
 */
export function strongestSolved(rows: readonly RatingTestRow[]): { name: string; tier: string } | null {
  return rows.filter((row) => row.passed)
    .reduce((best: RatingTestRow | null, row) => !best || tierLabelToNumber(row.tier) > tierLabelToNumber(best.tier) ? row : best, null);
}

function breakdownFromRows(rows: readonly RatingTestRow[]): RatingTestBreakdownItem[] {
  return rows.reduce((list, row) => {
    const item = list.find((entry) => entry.name === row.name);
    if (item) { item.total += 1; if (row.passed) item.solved += 1; }
    else list.push({ name: row.name, tier: row.tier, solved: row.passed ? 1 : 0, total: 1 });
    return list;
  }, [] as RatingTestBreakdownItem[]);
}

/** Every journey technique, easiest first: tier order, then the order the tier lists them. */
const SKILLS_BY_DIFFICULTY: readonly { level: Level; skill: LevelSkill }[] = LEVELS.flatMap((level) => level.skills.map((skill) => ({ level, skill })));

function difficultyIndex(skillId: string): number {
  const index = SKILLS_BY_DIFFICULTY.findIndex((entry) => entry.skill.id === skillId);
  return index < 0 ? Number.MAX_SAFE_INTEGER : index;
}

/**
 * The techniques to recommend from, best first. Unlike the "biggest gaps"
 * label order, a beginner is pointed at the easiest thing to fix:
 * - every graded round failed: easiest missed technique first;
 * - otherwise most-missed first, easiest first on a tie.
 */
export function recommendationOrder(rows: readonly RatingTestRow[]): string[] {
  const misses = new Map<string, number>();
  for (const row of rows) if (!row.passed) misses.set(row.skillId, (misses.get(row.skillId) ?? 0) + 1);
  const allFailed = rows.length > 0 && rows.every((row) => !row.passed);
  return [...misses.entries()]
    .sort((a, b) => (allFailed ? 0 : b[1] - a[1]) || difficultyIndex(a[0]) - difficultyIndex(b[0]))
    .map(([skillId]) => skillId);
}

/** The Convert It link for a rating, the same one the result card's text link uses. */
export function convertItHref(rating: number | null): string {
  return rating !== null ? `/convert-it?elo=${rating}` : '/convert-it';
}

/** The first lesson of a skill that is free in full (one-example lessons), if any. */
function freeLessonOf(skill: LevelSkill): LevelSkill['lessons'][number] | null {
  return skill.lessons.find((lesson) => isFreeLessonRef(lesson.courseId, lesson.lessonId)) ?? null;
}

/**
 * Everything solved: a free-in-full lesson for a technique this test didn't
 * already show they can do, as long as it fits their level, meaning at most one
 * tier below their rated tier (or their hardest solved tier with no rating).
 * "First example free" Premium lessons don't count. The fitting technique closest
 * to their level wins. Null when none fits, so the card offers Convert It instead
 * of re-teaching something solved or showing a Premium paywall.
 */
export function freeStepAfterSolved(
  rating: number | null,
  rows: readonly RatingTestRow[],
): { level: Level; skill: LevelSkill; lesson: LevelSkill['lessons'][number] } | null {
  const solvedIds = new Set(rows.filter((row) => row.passed).map((row) => row.skillId));
  const solvedTiers = rows.filter((row) => row.passed).map((row) => skillById(row.skillId)?.level.id ?? 0);
  const anchor = rating !== null ? tierForElo(rating) : Math.max(0, ...solvedTiers);
  if (!anchor) return null;
  const floor = anchor - 200;
  for (const entry of [...SKILLS_BY_DIFFICULTY].reverse()) {
    if (solvedIds.has(entry.skill.id) || entry.level.id < floor) continue;
    const lesson = freeLessonOf(entry.skill);
    if (lesson) return { ...entry, lesson };
  }
  return null;
}

/**
 * The recommended technique and its lesson: the easiest-to-fix measured gap,
 * or, when everything was solved, a fitting free lesson they haven't shown or
 * else Convert It. The result card and homepage Up next both read this, so they
 * always agree. Every published lesson opens at its first example, so diagnosis
 * always leads directly into treatment.
 */
function recommendedLesson(rating: number | null, rows: readonly RatingTestRow[]): { tier: Level | null; skill: LevelSkill | null; href: string; isFree: boolean; action: 'lesson' | 'convert-it' } {
  const ratedTier = rating !== null ? levelById(tierForElo(rating)) : null;
  if (rows.length > 0 && rows.every((row) => row.passed)) {
    const step = freeStepAfterSolved(rating, rows);
    if (!step) return { tier: ratedTier, skill: null, href: convertItHref(rating), isFree: true, action: 'convert-it' };
    return { tier: step.level, skill: step.skill, href: `/courses/${step.lesson.courseId}/${step.lesson.lessonId}/learn`, isFree: true, action: 'lesson' };
  }
  const measuredGap = recommendationOrder(rows).map((id) => skillById(id)).find((found) => !!found?.skill.lessons[0]) ?? null;
  // Only the tactics rounds were missed: there is no endgame technique to name, so point at the Tactics lessons.
  if (!measuredGap && rows.some((row) => !row.passed && row.skillId === TACTICS_SKILL) && rows.every((row) => row.passed || row.skillId === TACTICS_SKILL)) {
    return { tier: ratedTier, skill: null, href: '/learn/tactics', isFree: true, action: 'lesson' };
  }
  const tier = measuredGap?.level ?? ratedTier;
  const skill = measuredGap?.skill ?? ratedTier?.skills[0] ?? null;
  const lesson = skill?.lessons[0];
  const href = lesson ? `/courses/${lesson.courseId}/${lesson.lessonId}/learn` : journeyPathHref(tier?.id ?? null);
  const isFree = !!lesson;
  return { tier, skill, href, isFree, action: 'lesson' };
}

/** The reason line for the recommended skill's misses; null when nothing clear (e.g. only given up). */
export function gapNoteFor(
  skill: LevelSkill | null,
  positions: readonly { skillId: string }[],
  results: readonly (ExamPositionResult | null | undefined)[],
): string | null {
  if (!skill) return null;
  let unfinished = 0, stalemate = 0, slipped = 0;
  positions.forEach((position, i) => {
    const result = results[i];
    if (!result || result.passed || position.skillId !== skill.id) return;
    if (result.reason === 'move_cap' || result.reason === 'repetition') unfinished += 1;
    else if (result.reason === 'stalemate') stalemate += 1;
    else if (result.reason === 'result_changed') slipped += 1;
  });
  const top = Math.max(unfinished, stalemate, slipped);
  if (top === 0) return null;
  if (unfinished === top) return `You had ${skill.name} won but didn’t finish it in time. The lesson shows the quick way.`;
  if (stalemate === top) return `You had ${skill.name} won but stalemated. The lesson shows how to avoid it.`;
  return `One move let ${skill.name} slip. The lesson shows the safe way.`;
}

export function summarizeRatingTest(params: {
  positions: readonly { skillId: string }[];
  results: readonly (ExamPositionResult | null | undefined)[];
  rating: number | null;
}): RatingTestSummary {
  const rows = ratingTestRows(params.positions, params.results);
  const gapSkills = gapSkillIds(rows);
  const gaps = gapSkills.slice(0, 2).map((id) => skillById(id)?.skill.name ?? id);
  const { tier, skill, href, isFree, action } = recommendedLesson(params.rating, rows);
  // A tactics round has no endgame position to retry, so it is never the correction.
  const retryable = (index: number) => params.positions[index]?.skillId !== TACTICS_SKILL;
  const correctionIndex = params.results.findIndex((result, index) =>
    !!result && !result.passed && retryable(index) && (!skill || params.positions[index]?.skillId === skill.id),
  );
  const firstMiss = params.results.findIndex((result, index) => !!result && !result.passed && retryable(index));
  const pickedCorrectionIndex = correctionIndex >= 0 ? correctionIndex : firstMiss >= 0 ? firstMiss : null;
  return {
    solved: rows.filter((row) => row.passed).length,
    total: rows.length,
    rows,
    gaps,
    breakdown: breakdownFromRows(rows),
    recommendedTier: tier,
    recommendedSkill: skill,
    recommendedCourseName: skill?.lessons[0] ? COURSE_NAMES[skill.lessons[0].courseId] ?? skill.lessons[0].courseId : null,
    recommendedHref: href,
    recommendedIsFree: isFree,
    recommendedAction: action,
    gapNote: gapNoteFor(skill, params.positions, params.results),
    correctionIndex: pickedCorrectionIndex,
    correctionLabel: pickedCorrectionIndex === null ? null : skillById(params.positions[pickedCorrectionIndex]?.skillId)?.skill.name ?? null,
  };
}

/** True when the entire lesson is free (its catalogue entry has one example). */
export function isFreeLessonRef(courseId: string, lessonId: string): boolean {
  return freeLessonKeysByTier.has(`${courseId}:${lessonId}`);
}

/** Techniques missed in rating tests (latest result per position), most-missed first (harder tier first on a tie), as skill ids. */
export function missedRatingSkills(
  evidence: readonly { skillId: string; positionId: string; passed: boolean; at: string; source: string }[],
): string[] {
  const latest = new Map<string, { skillId: string; passed: boolean; at: string }>();
  for (const item of evidence) {
    if (item.source !== 'rating') continue;
    const seen = latest.get(item.positionId);
    if (!seen || item.at > seen.at) latest.set(item.positionId, item);
  }
  const misses = new Map<string, number>();
  for (const item of latest.values()) if (!item.passed) misses.set(item.skillId, (misses.get(item.skillId) ?? 0) + 1);
  // Harder tier first on a tie, the same order as the result card's gaps.
  const tier = (skillId: string) => skillById(skillId)?.level.id ?? 0;
  return [...misses.entries()].sort((a, b) => b[1] - a[1] || tier(b[0]) - tier(a[0])).map(([skillId]) => skillId);
}

/**
 * Techniques the player missed in rating tests whose lesson is Premium,
 * most-missed first, at most `limit` names.
 */
export function premiumGapNames(
  evidence: readonly { skillId: string; positionId: string; passed: boolean; at: string; source: string }[],
  limit = 2,
): string[] {
  return missedRatingSkills(evidence)
    .flatMap((skillId) => {
      const skill = skillById(skillId)?.skill;
      const lesson = skill?.lessons[0];
      return skill && lesson && !isFreeLessonRef(lesson.courseId, lesson.lessonId) ? [skill.name] : [];
    })
    .slice(0, limit);
}

/** Smallest Elo gain worth naming: below this, "+10" reads as no reason at all. */
export const MIN_SHOWN_GAIN = 30;

export interface NextGain { skillId: string; name: string; gain: number; free: boolean; href: string }

/**
 * The player's next biggest Elo gain among techniques they missed in rating
 * tests: what passing that technique's Mastery Test would add to their
 * estimate (the same calculation the homepage shows). Null when nothing
 * missed is worth at least MIN_SHOWN_GAIN.
 */
export function nextGain(inputs: EstimateInputs, exclude: readonly string[] = [], now = new Date()): NextGain | null {
  const candidates = missedRatingSkills(inputs.evidence).filter((id) => !exclude.includes(id));
  const best = eloGains(inputs, candidates, now).find((gain) => gain.gain >= MIN_SHOWN_GAIN);
  if (!best) return null;
  const skill = skillById(best.skillId)?.skill;
  const lesson = skill?.lessons[0];
  if (!skill || !lesson) return null;
  return {
    skillId: best.skillId, name: skill.name, gain: best.gain,
    free: isFreeLessonRef(lesson.courseId, lesson.lessonId),
    href: `/courses/${lesson.courseId}/${lesson.lessonId}/learn`,
  };
}

/** The biggest gain among missed techniques whose lesson is Premium (see nextGain). */
export function nextPremiumGain(inputs: EstimateInputs, exclude: readonly string[] = [], now = new Date()): NextGain | null {
  const free = LEVELS.flatMap((level) => level.skills)
    .filter((skill) => skill.lessons[0] && isFreeLessonRef(skill.lessons[0].courseId, skill.lessons[0].lessonId))
    .map((skill) => skill.id);
  return nextGain(inputs, [...exclude, ...free], now);
}

/** What passing one technique's Mastery Test would add to the estimate, or 0. */
export function gainFor(inputs: EstimateInputs, skillId: string, now = new Date()): number {
  return eloGains(inputs, [skillId], now)[0]?.gain ?? 0;
}

export interface PathStep { skillId: string; name: string; gain: number; free: boolean; href: string }

/**
 * The player's quickest route up: up to `limit` techniques, biggest gain
 * first, each gain counted on top of the ones before it, so the steps add up
 * to exactly what learning all of them would add (independent gains overlap
 * and would overstate the total). Steps under 10 Elo are left out.
 */
export function eloPath(inputs: EstimateInputs, candidates: readonly string[], limit = 3, now = new Date()): PathStep[] {
  const steps: PathStep[] = [];
  let current = inputs;
  let left = [...new Set(candidates)];
  while (steps.length < limit) {
    const best = eloGains(current, left, now)[0];
    if (!best || best.gain < 10) break;
    const skill = skillById(best.skillId)?.skill;
    const lesson = skill?.lessons[0];
    left = left.filter((id) => id !== best.skillId);
    if (!skill || !lesson) continue;
    steps.push({
      skillId: best.skillId, name: skill.name, gain: best.gain,
      // Every lesson path can be entered for free; longer lessons show the
      // Premium offer only after example one has delivered value.
      free: true,
      href: `/courses/${lesson.courseId}/${lesson.lessonId}/learn`,
    });
    current = withMastered(current, best.skillId, now);
  }
  return steps;
}
