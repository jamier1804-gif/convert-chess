import { browser } from '$app/environment';
import {
  ENDGAME_CATEGORIES,
  CATEGORY_LABEL,
  type EndgameCategory,
} from '$lib/endgame/categories';
import type { GameKey } from '$lib/data/skills';
import {
  CONCEPT_INFO,
  ENDGAME_CONCEPTS,
  REVIEW_UNREACHABLE_CONCEPTS,
  type EndgameConcept,
} from '$lib/endgame/concepts';
import { enrollConcept, unenrollConcept, isGraduated, reviewSchedule } from '$lib/training/spacedRepetition';
import { get } from 'svelte/store';

const KEY = 'cc-endgame-evidence';
export const MAX_EVIDENCE = 1000;
export const DIAGNOSTIC_MIN_ATTEMPTS = 8;
export const CONCEPT_MIN_ATTEMPTS = 5;
/** Accuracy below this, with enough attempts, auto-enrolls a concept into
 *  the spaced-repetition queue; above it, a concept already in the queue
 *  that's reached a late enough box graduates back out. */
const WEAK_ACCURACY_THRESHOLD = 0.7;

export interface LocalEvidence {
  key: string;
  gameKey: GameKey;
  category: EndgameCategory;
  concept?: EndgameConcept | null;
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

export interface DiagnosticConceptStat {
  concept: EndgameConcept;
  label: string;
  attempts: number;
  correct: number;
  accuracy: number | null;
  trend: 'up' | 'down' | 'flat' | null;
  enoughData: boolean;
  lastAttemptAt: string | null;
  courseId: string;
  courseTitle: string;
  reason: string;
}

export const COURSE_RECOMMENDATION: Record<EndgameCategory, CourseRecommendation> = {
  pawn: {
    courseId: 'pawn-endgame-fundamentals',
    title: 'Pawn Endgame Fundamentals',
    reason: 'Build the king positioning and promotion patterns that decide pawn endings.',
  },
  rook: {
    courseId: 'rook-endgames',
    title: 'Rook Endgames',
    reason: 'Learn the essential bridge-building technique for converting rook endings.',
  },
  minor: {
    courseId: 'minor-piece-pawn-endgames',
    title: 'Minor Piece + Pawn Endgames',
    reason: 'Train promotion-square control and the fortress patterns that decide bishop endings.',
  },
  queen: {
    courseId: 'queen-vs-pawn-endgames',
    title: 'Queen vs Pawn Endgames',
    reason: 'Practise the checking patterns and fortress exceptions in queen endings.',
  },
  other: {
    courseId: 'basic-checkmates',
    title: 'Basic Checkmating Techniques',
    reason: 'Sharpen piece coordination and practise finishing won positions without stalemate.',
  },
};

export function readEvidence(): LocalEvidence[] {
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
  concept?: EndgameConcept | null;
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
    concept: input.concept ?? null,
    correct: input.correct,
    occurredAt: new Date().toISOString(),
  });
  try { localStorage.setItem(KEY, JSON.stringify(evidence.slice(-MAX_EVIDENCE))); } catch { /* quota */ }
  import('$lib/stores/progressSync').then(({ pushProgress }) => pushProgress()).catch(() => { /* ignore */ });

  const concept = input.concept;
  if (concept && !REVIEW_UNREACHABLE_CONCEPTS.has(concept)) {
    updateReviewEnrollment(concept, evidence);
  }
}

/** Overwrite the evidence log wholesale — used only by cross-device sync to
 *  apply a merged server blob, never by normal attempt recording. */
export function replaceEvidence(evidence: LocalEvidence[]): void {
  if (!browser) return;
  try { localStorage.setItem(KEY, JSON.stringify(evidence.slice(-MAX_EVIDENCE))); } catch { /* quota */ }
}

/** After each attempt, enroll a newly-weak concept into the review queue,
 *  or graduate one out once it's both accurate again and far enough along
 *  its box progression to have demonstrated the recovery, not just guessed. */
function updateReviewEnrollment(concept: EndgameConcept, evidence: LocalEvidence[]): void {
  const rows = evidence.filter((item) => item.concept === concept);
  if (rows.length < CONCEPT_MIN_ATTEMPTS) return;
  const accuracy = rows.filter((item) => item.correct).length / rows.length;
  const schedule = get(reviewSchedule)[concept];
  if (accuracy < WEAK_ACCURACY_THRESHOLD) {
    if (!schedule) enrollConcept(concept);
    return;
  }
  if (schedule && isGraduated(schedule)) unenrollConcept(concept);
}

function trendFor(sequence: boolean[], minimum = DIAGNOSTIC_MIN_ATTEMPTS): 'up' | 'down' | 'flat' | null {
  if (sequence.length < minimum) return null;
  const midpoint = Math.floor(sequence.length / 2);
  const accuracy = (items: boolean[]) => items.filter(Boolean).length / items.length;
  const delta = accuracy(sequence.slice(midpoint)) - accuracy(sequence.slice(0, midpoint));
  if (delta >= 0.1) return 'up';
  if (delta <= -0.1) return 'down';
  return 'flat';
}

export function readLocalDiagnostics(): {
  categories: DiagnosticCategoryStat[];
  concepts: DiagnosticConceptStat[];
  weakestCategory: EndgameCategory | null;
  weakestConcept: EndgameConcept | null;
  minAttempts: number;
  conceptMinAttempts: number;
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
  const concepts = ENDGAME_CONCEPTS.map((concept): DiagnosticConceptStat => {
    const rows = evidence.filter((item) => item.concept === concept);
    const correct = rows.filter((item) => item.correct).length;
    const enoughData = rows.length >= CONCEPT_MIN_ATTEMPTS;
    return {
      concept,
      label: CONCEPT_INFO[concept].label,
      attempts: rows.length,
      correct,
      accuracy: enoughData ? Math.round((correct / rows.length) * 100) : null,
      trend: trendFor(rows.map((item) => item.correct), CONCEPT_MIN_ATTEMPTS),
      enoughData,
      lastAttemptAt: rows.at(-1)?.occurredAt ?? null,
      courseId: CONCEPT_INFO[concept].courseId,
      courseTitle: CONCEPT_INFO[concept].courseTitle,
      reason: CONCEPT_INFO[concept].reason,
    };
  }).filter((concept) => concept.attempts > 0);
  const ratedConcepts = concepts.filter((concept) => concept.accuracy != null);
  const weakestConcept = ratedConcepts.length
    ? ratedConcepts.reduce((a, b) => b.accuracy! < a.accuracy! ? b : a)
    : null;
  return {
    categories,
    concepts,
    weakestCategory: weakest?.category ?? null,
    weakestConcept: weakestConcept?.concept ?? null,
    minAttempts: DIAGNOSTIC_MIN_ATTEMPTS,
    conceptMinAttempts: CONCEPT_MIN_ATTEMPTS,
    totalAttempts: evidence.length,
  };
}
