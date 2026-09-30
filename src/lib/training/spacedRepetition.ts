// Spaced-repetition scheduler for weak endgame concepts.
//
// diagnostics.ts already knows WHICH concept you're weak at (per-concept
// accuracy over your attempt history). This module owns WHEN to bring it
// back: a Leitner box per concept that stretches the interval out on a
// correct rep and resets it on a wrong one, so a freshly-flagged weakness
// resurfaces in a day, then three days, then a week, tapering off as it
// stops being a weakness.
//
// Enrollment (who's in the queue) is driven by diagnostics.ts, not by this
// module — this module only tracks cadence for whatever concept it's told
// about. localStorage only, no reset token: unlike mastery.ts's practice
// bar, a review schedule has to survive across sessions and app reloads or
// the "come back in 3 days" promise breaks.

import { browser } from '$app/environment';
import { writable } from 'svelte/store';
import type { EndgameConcept } from '$lib/endgame/concepts';

const KEY = 'cc-review-schedule';
const SCHEMA_VERSION = 1;

/** Box intervals in days: how long until the next review after landing on
 *  this box. Index 0 = just enrolled / just got it wrong. */
export const BOX_INTERVALS_DAYS = [1, 3, 7, 16, 35, 90] as const;
export const REVIEW_PACK_SIZE = 4;
const MAX_BOX = BOX_INTERVALS_DAYS.length - 1;

/** Box a concept must reach, with a correct rep there, before it's eligible
 *  to graduate out of the active queue (see diagnostics.ts's unenroll check). */
export const GRADUATION_BOX = 3;

export interface ConceptSchedule {
  box: number;
  dueAt: string;
  lastReviewedAt: string | null;
  lastPackCompletedAt?: string | null;
  enrolledAt: string;
}

type ScheduleMap = Partial<Record<EndgameConcept, ConceptSchedule>>;

export interface StoredSchedule {
  version: number;
  concepts: ScheduleMap;
}

function dueAtForBox(box: number, from = new Date()): string {
  const days = BOX_INTERVALS_DAYS[Math.max(0, Math.min(MAX_BOX, box))];
  const due = new Date(from);
  due.setDate(due.getDate() + days);
  return due.toISOString();
}

function load(): ScheduleMap {
  if (!browser) return {};
  try {
    const raw = localStorage.getItem(KEY);
    const v = raw ? (JSON.parse(raw) as StoredSchedule) : null;
    if (!v || typeof v !== 'object' || v.version !== SCHEMA_VERSION) return {};
    return v.concepts ?? {};
  } catch {
    return {};
  }
}

const store = writable<ScheduleMap>(load());
let hydrated = false;
store.subscribe((v) => {
  if (!browser) return;
  try {
    const payload: StoredSchedule = { version: SCHEMA_VERSION, concepts: v };
    localStorage.setItem(KEY, JSON.stringify(payload));
  } catch {
    /* quota / disabled — in-memory only */
  }
  // Skip the write this subscribe fires on module load (the initial value
  // read straight back out) — only real changes should trigger a sync push.
  if (hydrated) {
    import('$lib/stores/progressSync').then(({ pushProgress }) => pushProgress()).catch(() => { /* ignore */ });
  }
  hydrated = true;
});

/** Overwrite the schedule wholesale — used only by cross-device sync to
 *  apply a merged server blob, never by normal enroll/review calls. */
export function replaceSchedule(map: ScheduleMap): void {
  store.set(map);
}

export const reviewSchedule = { subscribe: store.subscribe };

/** Add a concept to the active review queue, if it isn't already in it. */
export function enrollConcept(concept: EndgameConcept): void {
  store.update((map) => {
    if (map[concept]) return map;
    const now = new Date().toISOString();
    return {
      ...map,
      [concept]: { box: 0, dueAt: dueAtForBox(0), lastReviewedAt: null, enrolledAt: now },
    };
  });
}

/** Remove a concept from the active review queue (e.g. once mastered). */
export function unenrollConcept(concept: EndgameConcept): void {
  store.update((map) => {
    if (!map[concept]) return map;
    const next = { ...map };
    delete next[concept];
    return next;
  });
}

/** Record a review rep for a concept already in the queue — advances or
 *  resets its box. No-ops if the concept isn't enrolled (a normal drill on
 *  a concept that hasn't been flagged weak yet shouldn't start a schedule). */
export function recordReviewOutcome(concept: EndgameConcept, correct: boolean): ConceptSchedule | null {
  let result: ConceptSchedule | null = null;
  store.update((map) => {
    const cur = map[concept];
    if (!cur) return map;
    const box = correct ? Math.min(MAX_BOX, cur.box + 1) : 0;
    const now = new Date().toISOString();
    const next: ConceptSchedule = { ...cur, box, dueAt: dueAtForBox(box), lastReviewedAt: now };
    result = next;
    return { ...map, [concept]: next };
  });
  return result;
}

/**
 * A review pack is one scheduling event, even though it contains several
 * drills. Advancing after every drill lets a single sitting skip several
 * intervals, so the box changes only once when the finite pack is finished.
 */
export function reviewPackBox(box: number, correct: number, attempts: number): number {
  if (attempts <= 0) return Math.max(0, Math.min(MAX_BOX, box));
  return correct / attempts >= 0.75 ? Math.min(MAX_BOX, box + 1) : 0;
}

export function recordReviewPackOutcome(
  concepts: readonly EndgameConcept[],
  correct: number,
  attempts: number,
): void {
  if (!concepts.length || attempts <= 0) return;
  const now = new Date().toISOString();
  store.update((map) => {
    const next = { ...map };
    for (const concept of concepts) {
      const cur = next[concept];
      if (!cur) continue;
      const box = reviewPackBox(cur.box, correct, attempts);
      next[concept] = {
        ...cur,
        box,
        dueAt: dueAtForBox(box),
        lastReviewedAt: now,
        lastPackCompletedAt: now,
      };
    }
    return next;
  });
}

export function isDue(schedule: ConceptSchedule, now = new Date()): boolean {
  return new Date(schedule.dueAt).getTime() <= now.getTime();
}

export function isGraduated(schedule: ConceptSchedule): boolean {
  return schedule.box >= GRADUATION_BOX;
}

/** Concepts past their dueAt, for the "Practice these again" widget. */
export function dueConcepts(map: ScheduleMap, now = new Date()): EndgameConcept[] {
  return (Object.keys(map) as EndgameConcept[]).filter((c) => {
    const s = map[c];
    return s ? isDue(s, now) : false;
  });
}
