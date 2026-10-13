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
    title: "Build your pawn-ending foundation",
    body: "Learn the Rule of the Square, then come back and spot these decisions faster.",
    href: "/courses/pawn-endgame-fundamentals/rule-of-the-square-box/learn",
  },
  rook: {
    title: "Make the board easier to read",
    body: "Start with a guided free lesson, then apply the same calculation process here.",
    href: "/courses/pawn-endgame-fundamentals/rule-of-the-square-box/learn",
  },
  minor: {
    title: "Make the board easier to read",
    body: "Start with a guided free lesson, then apply the same calculation process here.",
    href: "/courses/pawn-endgame-fundamentals/rule-of-the-square-box/learn",
  },
  queen: {
    title: "Practise queen-versus-pawn decisions",
    body: "Try a guided free lesson on stopping a runaway pawn with the queen.",
    href: "/courses/queen-vs-pawn-endgames/queen-pawn-1/learn",
  },
  other: {
    title: "Turn the pattern into a technique",
    body: "Try a guided free lesson, then return and use the idea under pressure.",
    href: "/courses/pawn-endgame-fundamentals/rule-of-the-square-box/learn",
  },
};

export function nextStepForCategory(category: EndgameCategory): SobNextStep {
  return NEXT_STEP[category];
}
