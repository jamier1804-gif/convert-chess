import type { EndgameCategory } from "$lib/endgame/categories";

export const SOB_ONBOARDING_STORAGE_KEY = "cc_sob_onboarding_completed";
export const SOB_ONBOARDING_POSITIONS = 5;
export const SOB_ONBOARDING_TIME = 25;

export interface OnboardingDrill {
  is_safe: boolean;
  difficulty: number;
}

/**
 * Build a predictable first run from the easiest available positions while
 * alternating verdicts. The normal game keeps its larger random pool.
 */
export function selectOnboardingDrills<T extends OnboardingDrill>(
  safe: readonly T[],
  blunders: readonly T[],
  count = SOB_ONBOARDING_POSITIONS,
): T[] {
  const safeQueue = [...safe].sort((a, b) => a.difficulty - b.difficulty);
  const blunderQueue = [...blunders].sort(
    (a, b) => a.difficulty - b.difficulty,
  );
  const selected: T[] = [];
  let wantSafe = true;

  while (selected.length < count && (safeQueue.length || blunderQueue.length)) {
    const preferred = wantSafe ? safeQueue : blunderQueue;
    const fallback = wantSafe ? blunderQueue : safeQueue;
    const next = preferred.shift() ?? fallback.shift();
    if (!next) break;
    selected.push(next);
    wantSafe = !wantSafe;
  }

  return selected;
}

export function shouldFinishSobRun(args: {
  onboarding: boolean;
  answered: number;
  lives: number;
}): boolean {
  if (args.onboarding) return args.answered >= SOB_ONBOARDING_POSITIONS;
  return args.lives <= 0;
}

export interface SobNextStep {
  title: string;
  body: string;
  href: string;
}

const NEXT_STEP: Record<EndgameCategory, SobNextStep> = {
  pawn: {
    title: "Rule of the Square",
    body: "Learn the Rule of the Square, then come back and spot these decisions faster.",
    href: "/courses/pawn-endgame-fundamentals/rule-of-the-square-box/learn",
  },
  rook: {
    title: "Rule of the Square",
    body: "Most rook endings are decided by whether a passed pawn can be caught. Learn to count that in seconds.",
    href: "/courses/pawn-endgame-fundamentals/rule-of-the-square-box/learn",
  },
  minor: {
    title: "Rule of the Square",
    body: "Once the pieces come off, it is a pawn race. Learn to judge it in seconds.",
    href: "/courses/pawn-endgame-fundamentals/rule-of-the-square-box/learn",
  },
  queen: {
    title: "Queen against a pawn",
    body: "Try a guided free lesson on stopping a runaway pawn with the queen.",
    href: "/courses/queen-vs-pawn-endgames/queen-pawn-1/learn",
  },
  other: {
    title: "Rule of the Square",
    body: "Try a guided free lesson, then return and use the idea under pressure.",
    href: "/courses/pawn-endgame-fundamentals/rule-of-the-square-box/learn",
  },
};

export function nextStepForCategory(category: EndgameCategory): SobNextStep {
  return NEXT_STEP[category];
}

export interface CheckupWeakSpot {
  category: EndgameCategory;
  correct: number;
  total: number;
}

/**
 * The endgame type the player did worst on in the check-up: lowest accuracy,
 * ties broken by more misses. Null when nothing was missed.
 */
export function checkupWeakSpot(
  answers: readonly { category: EndgameCategory; correct: boolean }[],
): CheckupWeakSpot | null {
  const byCategory = new Map<EndgameCategory, CheckupWeakSpot>();
  for (const { category, correct } of answers) {
    const row = byCategory.get(category) ?? { category, correct: 0, total: 0 };
    row.total++;
    if (correct) row.correct++;
    byCategory.set(category, row);
  }
  const missed = [...byCategory.values()].filter((r) => r.correct < r.total);
  if (!missed.length) return null;
  return missed.sort(
    (a, b) =>
      a.correct / a.total - b.correct / b.total ||
      (b.total - b.correct) - (a.total - a.correct),
  )[0];
}

/**
 * Premium courses that teach a check-up weak spot directly. Categories
 * without one fall back to the free lesson from nextStepForCategory().
 */
const PREMIUM_COURSE: Partial<Record<EndgameCategory, SobNextStep>> = {
  rook: {
    title: "Rook Endgames",
    body: "The Rook Endgames course covers the key techniques: Lucena, Philidor, the seventh rank and passive defence.",
    href: "/courses/rook-endgames",
  },
};

export function premiumCourseForCategory(
  category: EndgameCategory,
): SobNextStep | null {
  return PREMIUM_COURSE[category] ?? null;
}
