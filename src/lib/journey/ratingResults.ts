import { ratingLabel } from './rating';

/** One step of the plan shown on the rating-test results screen. */
export interface PlanStep {
  name: string;
  href: string;
  missed: boolean;
  solved: boolean;
  free: boolean | null;
}

/** One graded position, as scored by the test. */
export interface GradedRow {
  skillId: string;
  name: string;
  passed: boolean;
}

/**
 * The free lesson to lead with: the first plan step a free account can open
 * that the test showed was missed, or just the first free step if nothing
 * was missed. Null when the plan has no free step at all (Premium-only tier).
 */
export function pickFreeLesson(plan: readonly PlanStep[]): PlanStep | null {
  return plan.find((step) => step.free === true && step.missed) ?? plan.find((step) => step.free === true) ?? null;
}

/**
 * The technique most worth a Mastery Test: whichever missed skill came up
 * wrong the most times, ties going to whichever was seen first.
 */
export function topMissedSkill(rows: readonly GradedRow[]): { skillId: string; name: string } | null {
  const misses: { skillId: string; name: string; count: number }[] = [];
  for (const row of rows) {
    if (row.passed) continue;
    const existing = misses.find((m) => m.skillId === row.skillId);
    if (existing) existing.count += 1;
    else misses.push({ skillId: row.skillId, name: row.name, count: 1 });
  }
  if (!misses.length) return null;
  const top = misses.reduce((best, m) => (m.count > best.count ? m : best), misses[0]);
  return { skillId: top.skillId, name: top.name };
}

/** What a plan step's action link says: locked, free, or already-owned. */
export function stepActionLabel(free: boolean | null, premium: boolean): string {
  if (free === false && !premium) return 'Premium · 7 days free';
  return free ? 'Free lesson →' : 'Lesson →';
}

/** The save-box heading: the Elo reached, or a plain fallback before one exists. */
export function saveHeading(rating: number | null): string {
  return rating === null ? 'Save your result and watch it climb' : `Save your ≈${ratingLabel(rating)} and watch it climb`;
}
