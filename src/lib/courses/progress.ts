// Per-level course progress for signed-in players. Guests keep only the
// current component's state: these helpers neither read nor write progress
// until Auth has confirmed a real user.
//
// Keys are `${courseId}.${lineId}` — courseId is the COURSE id (e.g.
// "lucena-position"), not the track. A course's overall progress is the
// count of its line keys with a timestamp; a track's is the sum across its
// courses.

import { progressPersistenceEnabled } from '$lib/progressPersistence';

const KEY = 'cc-course-progress';
const LAST_COURSE_HREF_KEY = 'cc-last-course-href';
export const DEFAULT_COURSE_HREF = '/courses/basic-checkmates/queen-shrink-the-box/learn';

export interface LineProgress {
  learnCompletedAt?: string;
  // Lesson Challenge: when it was first completed, and the most items ever
  // solved on the first try in one go. The sync merge keeps the larger
  // number, so a better score on another device is never lost.
  challengeCompletedAt?: string;
  challengeBestFirstTry?: number;
  // Multi-example lessons: how many examples are finished, so leaving
  // part-way resumes at the next one instead of starting over.
  examplesDone?: number;
}

interface CourseResume {
  href: string;
  at: string;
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
  if (!progressPersistenceEnabled()) return {};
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
  if (!progressPersistenceEnabled()) return;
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

// Lessons finished in this page visit, kept in memory only: a guest's
// progress is never stored, but a lesson they've just finished still counts
// towards opening its Mastery Test until they reload.
const learnedThisVisit = new Set<string>();

/** Whether a lesson is finished: stored progress, or finished this visit. */
export function lessonLearned(courseId: string, lineId: string): boolean {
  return learnedThisVisit.has(lineProgressKey(courseId, lineId)) || !!readLineProgress(courseId, lineId).learnCompletedAt;
}

export function markLearnComplete(courseId: string, lineId: string): void {
  learnedThisVisit.add(lineProgressKey(courseId, lineId));
  const all = readAll();
  const key = lineProgressKey(courseId, lineId);
  if (all[key]?.learnCompletedAt) return; // already recorded — keep the original timestamp
  all[key] = { ...all[key], learnCompletedAt: new Date().toISOString() };
  writeAll(all);
}

/** Record that examples 1..`count` of a multi-example lesson are finished. */
export function markExamplesDone(courseId: string, lineId: string, count: number): void {
  const all = readAll();
  const key = lineProgressKey(courseId, lineId);
  const current = all[key] ?? {};
  if ((current.examplesDone ?? 0) >= count) return;
  all[key] = { ...current, examplesDone: count };
  writeAll(all);
}

export function markChallengeComplete(courseId: string, lineId: string, firstTry: number): void {
  const all = readAll();
  const key = lineProgressKey(courseId, lineId);
  const current = all[key] ?? {};
  all[key] = {
    ...current,
    challengeCompletedAt: current.challengeCompletedAt ?? new Date().toISOString(),
    challengeBestFirstTry: Math.max(current.challengeBestFirstTry ?? 0, firstTry),
  };
  writeAll(all);
}

// A lesson link, optionally pointing at one example of a multi-example lesson.
const LESSON_HREF_RE = /^\/courses\/[^/]+\/[^/]+\/learn(\?example=\d+)?$/;

/** Remember the exact lesson (and example) a learner should resume. */
export function rememberCourseHref(href: string): void {
  if (!progressPersistenceEnabled()) return;
  if (!LESSON_HREF_RE.test(href)) return;
  const resume: CourseResume = { href, at: new Date().toISOString() };
  try { localStorage.setItem(LAST_COURSE_HREF_KEY, JSON.stringify(resume)); } catch { return; }
  import('$lib/stores/progressSync').then(({ pushProgress }) => pushProgress()).catch(() => { /* ignore */ });
}

/** Whether this browser has ever started a lesson — drives the
 *  homepage's "Start Course" vs "Continue Course" label. Deliberately looser
 *  than readLastCourseHref's format check: even a stale/legacy value still
 *  means "not a first-time visitor." */
export function hasCourseProgress(): boolean {
  if (!progressPersistenceEnabled()) return false;
  try {
    return !!localStorage.getItem(LAST_COURSE_HREF_KEY);
  } catch {
    return false;
  }
}

export function readLastCourseHref(): string {
  if (!progressPersistenceEnabled()) return DEFAULT_COURSE_HREF;
  try {
    const raw = localStorage.getItem(LAST_COURSE_HREF_KEY) ?? '';
    // Accept the short-lived plain-string format written before resume state
    // gained a timestamp for cross-device conflict resolution.
    let href = raw;
    try { href = (JSON.parse(raw) as CourseResume)?.href ?? raw; } catch { /* legacy string */ }
    return LESSON_HREF_RE.test(href) ? href : DEFAULT_COURSE_HREF;
  } catch {
    return DEFAULT_COURSE_HREF;
  }
}

/** Examples finished in lessons not yet completed, by `${courseId}.${lineId}`. */
export function readExamplesInProgress(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [key, value] of Object.entries(readAll())) {
    if (value?.examplesDone && !value.learnCompletedAt) out[key] = value.examplesDone;
  }
  return out;
}

/** Every finished lesson, as `${courseId}.${lineId}` keys. */
export function readCompletedLessonKeys(): Set<string> {
  return new Set(Object.entries(readAll()).filter(([, value]) => !!value?.learnCompletedAt).map(([key]) => key));
}

/** The last lesson the player opened, or null if they never have. */
export function readResumeHref(): string | null {
  if (!progressPersistenceEnabled() || !hasCourseProgress()) return null;
  const href = readLastCourseHref();
  return href === DEFAULT_COURSE_HREF && !localStorage.getItem(LAST_COURSE_HREF_KEY)?.includes(DEFAULT_COURSE_HREF) ? null : href;
}
