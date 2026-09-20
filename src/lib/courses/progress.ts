// Per-line course progress (Learn completed / Practice perfected), kept in
// localStorage alongside the other arcade progress and synced cross-device
// via $lib/stores/progressSync — same convention as skill/history.ts and
// training/mastery.ts: read/write localStorage directly (works signed-out
// too), push a debounced sync after every write (no-op until signed in and
// pulled at least once).
//
// Keys are `${courseId}.${lineId}` — courseId is the COURSE id (e.g.
// "lucena-position"), not the track. A course's overall progress is the
// count of its line keys with a timestamp; a track's is the sum across its
// courses.

import { browser } from '$app/environment';

const KEY = 'cc-course-progress';

export interface LineProgress {
  learnCompletedAt?: string;
  practicePerfectedAt?: string;
}

export type CourseProgressMap = Record<string, LineProgress>; // key = `${courseId}.${lineId}`

// One-time rename from the pre-track-model course/line ids. Remove once
// nobody's local storage still has the old keys (there's no way to know
// that for certain, so this just stays — it's a no-op once migrated).
const KEY_RENAMES: Record<string, string> = {
  'rook-endgames.lucena': 'lucena-position.checks-from-behind',
};

export function lineProgressKey(courseId: string, lineId: string): string {
  return `${courseId}.${lineId}`;
}

function readAll(): CourseProgressMap {
  if (!browser) return {};
  try {
    const raw = localStorage.getItem(KEY);
    const obj = raw ? JSON.parse(raw) : {};
    if (!obj || typeof obj !== 'object') return {};
    let migrated = false;
    for (const [oldKey, newKey] of Object.entries(KEY_RENAMES)) {
      if (obj[oldKey] && !obj[newKey]) {
        obj[newKey] = obj[oldKey];
        migrated = true;
      }
    }
    if (migrated) {
      try { localStorage.setItem(KEY, JSON.stringify(obj)); } catch { /* quota */ }
    }
    return obj;
  } catch {
    return {};
  }
}

function writeAll(map: CourseProgressMap): void {
  if (!browser) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(map));
  } catch {
    return; // storage disabled — nothing more to do
  }
  import('$lib/stores/progressSync').then(({ pushProgress }) => pushProgress()).catch(() => { /* ignore */ });
}

export function readLineProgress(courseId: string, lineId: string): LineProgress {
  return readAll()[lineProgressKey(courseId, lineId)] ?? {};
}

export function markLearnComplete(courseId: string, lineId: string): void {
  const all = readAll();
  const key = lineProgressKey(courseId, lineId);
  if (all[key]?.learnCompletedAt) return; // already recorded — keep the original timestamp
  all[key] = { ...all[key], learnCompletedAt: new Date().toISOString() };
  writeAll(all);
}

export function markPracticePerfected(courseId: string, lineId: string): void {
  const all = readAll();
  const key = lineProgressKey(courseId, lineId);
  if (all[key]?.practicePerfectedAt) return;
  all[key] = { ...all[key], practicePerfectedAt: new Date().toISOString() };
  writeAll(all);
}

export function isPracticeUnlocked(courseId: string, lineId: string): boolean {
  return !!readLineProgress(courseId, lineId).learnCompletedAt;
}

/** Lines learned (Learn completed) out of `lineIds.length` for one course. */
export function courseLinesLearned(courseId: string, lineIds: string[]): number {
  const all = readAll();
  return lineIds.filter((id) => all[lineProgressKey(courseId, id)]?.learnCompletedAt).length;
}

/** Aggregate lines-learned / lines-total across every course in a track.
 * `courseLineIds` maps courseId -> that course's line ids (only courses
 * that are actually available and loaded need an entry). */
export function trackProgress(courseLineIds: Record<string, string[]>): { learned: number; total: number } {
  const all = readAll();
  let learned = 0;
  let total = 0;
  for (const [courseId, lineIds] of Object.entries(courseLineIds)) {
    total += lineIds.length;
    learned += lineIds.filter((id) => all[lineProgressKey(courseId, id)]?.learnCompletedAt).length;
  }
  return { learned, total };
}
