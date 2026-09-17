// The benchmark behind "have I fixed this weakness yet?".
//
// The old training pack called itself complete the moment you *finished* four
// runs, regardless of how you played — you could bomb every drill and still
// tick it green. That made the plan meaningless. Mastery replaces it: a bar
// that only moves when you actually get drills right, and moves back down when
// you don't.
//
//   correct drill  → +1
//   wrong drill    → −1 (floored at 0)
//   reach TARGET   → the category is mastered
//
// Net-progress scoring is the point: you can't grind past the benchmark by
// spamming attempts, because a coin-flipper hovers around zero. Sustained
// accuracy is the only way up.
//
// localStorage only, same custody stance as the other training stores. Keyed
// by category, and stamped with the diagnosis that set the goal so a fresh
// analysis starts a fresh bar.

import { browser } from '$app/environment';
import { writable } from 'svelte/store';
import type { EndgameCategory } from '$lib/endgame/categories';

const KEY = 'cc-mastery';

/** Correct drills (net) needed to master a category. */
export const MASTERY_TARGET = 15;

export interface CategoryMastery {
  /** Net correct, 0..MASTERY_TARGET. */
  score: number;
  /** Every drill attempted for this category, ever — for the "you've done N" line. */
  attempts: number;
  correct: number;
  /** Best net score reached, so a bad run doesn't erase the sense of progress. */
  best: number;
  /** `storedAt` of the diagnosis this bar belongs to; a new one resets it. */
  since: string;
  /** Set once the bar first hits the target. */
  masteredAt: string | null;
}

export type MasteryMap = Partial<Record<EndgameCategory, CategoryMastery>>;

const empty = (since: string): CategoryMastery => ({
  score: 0, attempts: 0, correct: 0, best: 0, since, masteredAt: null,
});

function load(): MasteryMap {
  if (!browser) return {};
  try {
    const raw = localStorage.getItem(KEY);
    const v = raw ? JSON.parse(raw) : null;
    return v && typeof v === 'object' ? (v as MasteryMap) : {};
  } catch {
    return {};
  }
}

const store = writable<MasteryMap>(load());
store.subscribe((v) => {
  if (!browser) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* quota / disabled — in-memory only */
  }
});

export const mastery = { subscribe: store.subscribe };

/**
 * Read a category's bar, resetting it when it belongs to an older diagnosis.
 * `since` is the current diagnosis's `storedAt`.
 */
export function masteryFor(map: MasteryMap, category: EndgameCategory, since: string): CategoryMastery {
  const m = map[category];
  if (!m || m.since !== since) return empty(since);
  return m;
}

/** Record one graded drill. Returns the updated bar. */
export function recordDrill(
  category: EndgameCategory,
  since: string,
  correct: boolean,
): CategoryMastery {
  let next = empty(since);
  store.update((map) => {
    const cur = masteryFor(map, category, since);
    const score = Math.max(0, Math.min(MASTERY_TARGET, cur.score + (correct ? 1 : -1)));
    next = {
      score,
      attempts: cur.attempts + 1,
      correct: cur.correct + (correct ? 1 : 0),
      best: Math.max(cur.best, score),
      since,
      masteredAt: cur.masteredAt ?? (score >= MASTERY_TARGET ? new Date().toISOString() : null),
    };
    return { ...map, [category]: next };
  });
  return next;
}

export const isMastered = (m: CategoryMastery) => m.score >= MASTERY_TARGET;
