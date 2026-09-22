import { browser } from '$app/environment';
import {
  ENDGAME_CATEGORIES,
  CATEGORY_LABEL,
  type EndgameCategory,
} from '$lib/endgame/categories';
import type { GameKey } from '$lib/data/skills';

const KEY = 'cc-endgame-evidence';
const MAX_EVIDENCE = 1000;
export const DIAGNOSTIC_MIN_ATTEMPTS = 8;

interface LocalEvidence {
  key: string;
  gameKey: GameKey;
  category: EndgameCategory;
  correct: boolean;
  occurredAt: string;
}

export interface DiagnosticCategoryStat {
  category: EndgameCategory;
  label: string;
  attempts: number;
  correct: number;
  accuracy: number | null;
  trend: 'up' | 'down' | 'flat' | null;
  enoughData: boolean;
  lastAttemptAt: string | null;
}

export interface CourseRecommendation {
  courseId: string;
  title: string;
  reason: string;
}

export const COURSE_RECOMMENDATION: Record<EndgameCategory, CourseRecommendation> = {
  pawn: {
    courseId: 'opposition-key-squares',
    title: 'Opposition and Key Squares',
    reason: 'Build the king positioning and promotion patterns that decide pawn endings.',
  },
  rook: {
    courseId: 'lucena-position',
    title: 'The Lucena Position',
    reason: 'Learn the essential bridge-building technique for converting rook endings.',
  },
  minor: {
    courseId: 'bishop-vs-pawns',
    title: 'Bishop vs Pawns',
    reason: 'Train promotion-square control and the races that decide minor-piece endings.',
  },
  queen: {
    courseId: 'queen-vs-pawn-7th',
    title: 'Queen vs Pawn on the 7th',
    reason: 'Practise the checking patterns and fortress exceptions in queen endings.',
  },
  other: {
    courseId: 'bishop-knight-mate',
    title: 'Bishop and Knight Mate',
    reason: 'Sharpen piece coordination and the technique needed to finish unusual endings.',
  },
};

function readEvidence(): LocalEvidence[] {
  if (!browser) return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordLocalDiagnosticAttempt(input: {
  gameKey: GameKey;
  contentId: string | number;
  category: EndgameCategory | null | undefined;
  correct: boolean | undefined;
}): void {
  if (!browser || !input.category || typeof input.correct !== 'boolean') return;
  const key = `${input.gameKey}:${String(input.contentId)}`;
  const evidence = readEvidence();
  if (evidence.some((item) => item.key === key)) return;
  evidence.push({
    key,
    gameKey: input.gameKey,
    category: input.category,
    correct: input.correct,
    occurredAt: new Date().toISOString(),
  });
  try { localStorage.setItem(KEY, JSON.stringify(evidence.slice(-MAX_EVIDENCE))); } catch { /* quota */ }
}

function trendFor(sequence: boolean[]): 'up' | 'down' | 'flat' | null {
  if (sequence.length < DIAGNOSTIC_MIN_ATTEMPTS) return null;
  const midpoint = Math.floor(sequence.length / 2);
  const accuracy = (items: boolean[]) => items.filter(Boolean).length / items.length;
  const delta = accuracy(sequence.slice(midpoint)) - accuracy(sequence.slice(0, midpoint));
  if (delta >= 0.1) return 'up';
  if (delta <= -0.1) return 'down';
  return 'flat';
}

export function readLocalDiagnostics(): {
  categories: DiagnosticCategoryStat[];
  weakestCategory: EndgameCategory | null;
  minAttempts: number;
  totalAttempts: number;
} {
  const evidence = readEvidence();
  const categories = ENDGAME_CATEGORIES.map((category): DiagnosticCategoryStat => {
    const rows = evidence.filter((item) => item.category === category);
    const correct = rows.filter((item) => item.correct).length;
    const enoughData = rows.length >= DIAGNOSTIC_MIN_ATTEMPTS;
    return {
      category,
      label: CATEGORY_LABEL[category],
      attempts: rows.length,
      correct,
      accuracy: enoughData ? Math.round((correct / rows.length) * 100) : null,
      trend: trendFor(rows.map((item) => item.correct)),
      enoughData,
      lastAttemptAt: rows.at(-1)?.occurredAt ?? null,
    };
  });
  const rated = categories.filter((category) => category.accuracy != null);
  const weakest = rated.length
    ? rated.reduce((a, b) => b.accuracy! < a.accuracy! ? b : a)
    : null;
  return {
    categories,
    weakestCategory: weakest?.category ?? null,
    minAttempts: DIAGNOSTIC_MIN_ATTEMPTS,
    totalAttempts: evidence.length,
  };
}
