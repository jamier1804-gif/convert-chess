// Per-level course progress, kept in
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
const LAST_COURSE_HREF_KEY = 'cc-last-course-href';
export const DEFAULT_COURSE_HREF = '/courses/basic-checkmates/queen-shrink-the-box/learn';

export interface LineProgress {
  learnCompletedAt?: string;
}

interface CourseResume {
  href: string;
  at: string;
}

export type CourseProgressMap = Record<string, LineProgress>; // key = `${courseId}.${lineId}`

export const COURSE_PRACTICE_LINE_ID = 'course-practice';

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

export interface CompletedLesson {
  courseId: string;
  lessonId: string;
  completedAt: string;
}

/** Every finished guided lesson (not the final course-practice run). */
export function completedLessons(): CompletedLesson[] {
  return Object.entries(readAll()).flatMap(([key, progress]) => {
    const dot = key.indexOf('.');
    const lessonId = key.slice(dot + 1);
    if (dot <= 0 || !progress?.learnCompletedAt || lessonId === COURSE_PRACTICE_LINE_ID) return [];
    return [{ courseId: key.slice(0, dot), lessonId, completedAt: progress.learnCompletedAt }];
  });
}

/** Remember the exact lesson/practice destination a learner should resume. */
export function rememberCourseHref(href: string): void {
  if (!browser) return;
  if (!/^\/courses\/[^/]+\/(?:[^/]+\/learn|practice)$/.test(href)) return;
  const resume: CourseResume = { href, at: new Date().toISOString() };
  try { localStorage.setItem(LAST_COURSE_HREF_KEY, JSON.stringify(resume)); } catch { return; }
  import('$lib/stores/progressSync').then(({ pushProgress }) => pushProgress()).catch(() => { /* ignore */ });
}

/** Whether this browser has ever started a lesson/practice — drives the
 *  homepage's "Start Course" vs "Continue Course" label. Deliberately looser
 *  than readLastCourseHref's format check: even a stale/legacy value still
 *  means "not a first-time visitor." */
export function hasCourseProgress(): boolean {
  if (!browser) return false;
  try {
    return !!localStorage.getItem(LAST_COURSE_HREF_KEY);
  } catch {
    return false;
  }
}

export function readLastCourseHref(): string {
  if (!browser) return DEFAULT_COURSE_HREF;
  try {
    const raw = localStorage.getItem(LAST_COURSE_HREF_KEY) ?? '';
    // Accept the short-lived plain-string format written before resume state
    // gained a timestamp for cross-device conflict resolution.
    let href = raw;
    try { href = (JSON.parse(raw) as CourseResume)?.href ?? raw; } catch { /* legacy string */ }
    return /^\/courses\/[^/]+\/(?:[^/]+\/learn|practice)$/.test(href) ? href : DEFAULT_COURSE_HREF;
  } catch {
    return DEFAULT_COURSE_HREF;
  }
}

/** Lines learned (Learn completed) out of `lineIds.length` for one course. */
export function courseLinesLearned(courseId: string, lineIds: string[]): number {
  const all = readAll();
  return lineIds.filter((id) => all[lineProgressKey(courseId, id)]?.learnCompletedAt).length;
}

export function isCoursePracticeUnlocked(courseId: string, lineIds: string[]): boolean {
  return courseLinesLearned(courseId, lineIds) === lineIds.length;
}

export function isCourseComplete(courseId: string, lineIds: string[]): boolean {
  return isCoursePracticeUnlocked(courseId, lineIds)
    && !!readLineProgress(courseId, COURSE_PRACTICE_LINE_ID).learnCompletedAt;
}
