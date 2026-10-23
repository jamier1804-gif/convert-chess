/** One step of the plan shown on the rating-test results screen. */
export interface PlanStep {
  name: string;
  href: string;
  missed: boolean;
  solved: boolean;
  free: boolean | null;
}

/**
 * The free lesson to lead with: the first plan step a free account can open
 * that the test showed was missed, or just the first free step if nothing
 * was missed. Null when the plan has no free step at all (Premium-only tier).
 */
export function pickFreeLesson(plan: readonly PlanStep[]): PlanStep | null {
  return plan.find((step) => step.free === true && step.missed) ?? plan.find((step) => step.free === true) ?? null;
}
