// Per-course progress helpers extracted from the profile page so the
// trophy / countdown / rating views can each read the same source of truth
// without duplicating the localStorage key conventions.
//
// All lookups are synchronous reads from localStorage and `courses` data —
// no network, no side effects. Safe to call from reactive Svelte
// statements (`$:`) on every change.

import { courses } from '$lib/data/courses';

// Non-practice levels are the "ordered curriculum" — what a player must
// finish to earn a course-level mastery trophy.
export function courseNonPracticeDrillIds(courseId: string): string[] {
  const c = courses.find(c => c.id === courseId);
  if (!c) return [];
  return (c.levels ?? [])
    .filter(l => !l.id.includes('practice'))
    .flatMap(l => l.drills.map((d: { id: string }) => d.id));
}

export function coursePracticeLevel(courseId: string) {
  const c = courses.find(c => c.id === courseId);
  return c?.levels?.find(l => l.id.includes('practice')) ?? null;
}

// Countdown bests are stored per (course, level, timeLimit). The "best"
// across all three time limits is what shows up on the profile.
export function getCountdownBest(courseId: string, levelId: string): number | null {
  if (typeof window === 'undefined') return null;
  const best = Math.max(0, ...[60, 90, 120].map(t => {
    const v = localStorage.getItem(`countdown-best-${courseId}-${levelId}-${t}`);
    return v ? parseInt(v) : 0;
  }));
  return best > 0 ? best : null;
}

// Mixed countdown lives under courseId='mixed' with an empty levelId,
// giving keys like `countdown-best-mixed--60`.
export function getMixedCountdownBest(): number | null {
  return getCountdownBest('mixed', '');
}
