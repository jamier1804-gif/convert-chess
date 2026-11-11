// Cross-device sync for the progress + stats that otherwise live only in
// localStorage: the arcade stat blobs, Endgame Rush best scores, and login-day
// history. (Name / avatar / rating already sync via /api/profile.)
//
// On login we PULL the server blob, UNION it with whatever is in local storage
// (so a device with pre-existing local progress contributes, not overwrites),
// apply the result, and write it back. Thereafter any change debounce-PUSHes the
// current state. localStorage stays the offline/guest cache; the server is the
// cross-device source of truth.

import { DAILY_KEY } from '$lib/review/daily';
import { get } from 'svelte/store';
import { browser } from '$app/environment';
import { loginDates } from './progress';
import { reviewSchedule, replaceSchedule, type StoredSchedule } from '$lib/training/spacedRepetition';
import { readEvidence, replaceEvidence, MAX_EVIDENCE, type LocalEvidence } from '$lib/skill/diagnostics';
import { COURSE_GAMES_KEY } from '$lib/courses/gameProgress';
import { TACTICS_KEY, clearGuestHandoff, replaceTacticsProgress, tacticsProgressForSync, type TacticsProgress } from '$lib/tactics/progress';
import { RATINGS_KEY, mergeModeRatings, readRatings, type ModeRatings } from '$lib/arcade/modeRating';
import { REVIEW_ACCOUNTS_KEY, mergeReviewAccounts, readReviewAccounts, type ReviewAccounts } from '$lib/review/accounts';
import { REVIEW_PROGRESS_KEY, mergeSnapshotStores, readSnapshotStore, replaceSnapshotStore, type SnapshotStore } from '$lib/review/progress';

// Arcade stat blobs kept as raw JSON under these localStorage keys.
const STAT_KEYS = [
  'sob-stats', 'mate-rush-stats', 'convert-it-stats', 'hold-the-draw-stats', 'arcade-ladder',
];
// Endgame Rush bests are stored under `countdown-best-mixed--<time>`.
const COUNTDOWN_PREFIX = 'countdown-best-';
// Other single-number bests, synced in the same max-wins map.
const BEST_KEYS = ['sob-best-run', 'sob-best-run-five'];
const isBestKey = (k: string) => k.startsWith(COUNTDOWN_PREFIX) || BEST_KEYS.includes(k);

// Per-mode trend history (src/lib/skill/history.ts) — kept as one JSON object
// keyed by game, each value a capped list of {t, v} points. Must match that
// file's cap so a merge can never grow the synced blob unbounded.
const MODE_HISTORY_KEY = 'cc-mode-history';
const MODE_HISTORY_CAP = 60;
// Per-line course progress (src/lib/courses/progress.ts) — a flat
// `{ "<courseId>.<lineId>": { learnCompletedAt?, challengeCompletedAt?, challengeBestFirstTry? } }`
// object. Scalar ISO-timestamp leaves merge fine through the generic
// mergeProgress() below (once set, a completion timestamp never needs to
// move backwards, and "prefer server" on a rare same-tick race is harmless).
const COURSE_PROGRESS_KEY = 'cc-course-progress';
const COURSE_RESUME_KEY = 'cc-last-course-href';
// Course game progress (src/lib/courses/gameProgress.ts) — `{ "<game>:<skillId>": [positionId, ...] }`.
// Arrays of ids merge as a de-duped union, so a position solved on either
// device stays solved.

interface HistoryPoint { t: string; v: number; }
type ModeHistory = Record<string, HistoryPoint[]>;

let pulled = false;             // don't push until we've merged the server state in
let pushTimer: ReturnType<typeof setTimeout> | null = null;

function readJson(key: string): unknown {
  try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : null; } catch { return null; }
}

function countdownBests(): Record<string, number> {
  const out: Record<string, number> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && isBestKey(k)) {
      const v = parseInt(localStorage.getItem(k) ?? '');
      if (!Number.isNaN(v)) out[k] = v;
    }
  }
  return out;
}

interface ProgressBlob {
  loginDates?: string[];
  stats?: Record<string, unknown>;
  countdownBests?: Record<string, number>;
  modeHistory?: ModeHistory;
  courses?: Record<string, unknown>;
  courseGames?: Record<string, string[]>;
  courseResume?: CourseResume | null;
  reviewSchedule?: StoredSchedule;
  evidence?: LocalEvidence[];
  /** Tactics lessons: `{ "<course>/<lesson>": { solved: [id], firstTry: [id] } }`. Arrays union across devices. */
  tactics?: TacticsProgress;
  /** Each practice mode's rating history. Merged by timestamp, not as a generic array. */
  modeRatings?: ModeRatings;
  /** The usernames to review games for; the copy changed last wins. */
  reviewAccounts?: ReviewAccounts;
  /** The coach report's weekly snapshots, per account and speed choice. Merged by date. */
  reviewProgress?: SnapshotStore;
}

interface CourseResume { href: string; at: string; }

function readModeHistory(): ModeHistory {
  const v = readJson(MODE_HISTORY_KEY);
  return v && typeof v === 'object' ? (v as ModeHistory) : {};
}

function readCourseResume(): CourseResume | null {
  const value = readJson(COURSE_RESUME_KEY) as CourseResume | null;
  return value && typeof value.href === 'string' && typeof value.at === 'string' ? value : null;
}

export function mergeCourseResume(local: CourseResume | null, server: CourseResume | null): CourseResume | null {
  if (!local) return server;
  if (!server) return local;
  return Date.parse(local.at) >= Date.parse(server.at) ? local : server;
}

// Evidence is a flat array of {key, ...} attempt records — dedupe by key
// (same dedupe the local writer already does) rather than a Set-based union,
// which would treat two objects with identical content as distinct, and
// re-cap to MAX_EVIDENCE so the merge can't grow the blob unbounded.
export function mergeEvidence(local: LocalEvidence[], server: LocalEvidence[]): LocalEvidence[] {
  const byKey = new Map<string, LocalEvidence>();
  for (const e of local ?? []) if (e && typeof e.key === 'string') byKey.set(e.key, e);
  for (const e of server ?? []) if (e && typeof e.key === 'string') byKey.set(e.key, e);
  return Array.from(byKey.values())
    .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt))
    .slice(-MAX_EVIDENCE);
}

// Per-concept schedule state isn't safely mergeable field-by-field (e.g.
// Math.max-ing `box` while keeping a stale `dueAt` from the other side would
// desync the two) — for each concept, keep whichever side reviewed it most
// recently, since that device holds the truer state.
export function mergeReviewSchedule(local?: StoredSchedule, server?: StoredSchedule): StoredSchedule {
  const l = local?.concepts ?? {};
  const s = server?.concepts ?? {};
  const out: StoredSchedule['concepts'] = {};
  const keys = new Set([...Object.keys(l), ...Object.keys(s)]) as Set<keyof typeof l>;
  for (const k of keys) {
    const a = l[k];
    const b = s[k];
    if (!a) { out[k] = b; continue; }
    if (!b) { out[k] = a; continue; }
    const aTime = Date.parse(a.lastReviewedAt ?? a.enrolledAt);
    const bTime = Date.parse(b.lastReviewedAt ?? b.enrolledAt);
    out[k] = bTime > aTime ? b : a;
  }
  return { version: 1, concepts: out };
}

// Arrays of {t, v} points need dedupe-by-timestamp + re-cap to the most
// recent N — the generic union merge below (Set-based, no re-cap) can't do
// that correctly for arrays of objects, so this field is merged by hand
// instead of going through mergeProgress().
export function mergeModeHistory(local: ModeHistory, server: ModeHistory): ModeHistory {
  const out: ModeHistory = {};
  const keys = new Set([...Object.keys(local ?? {}), ...Object.keys(server ?? {})]);
  for (const k of keys) {
    const byTimestamp = new Map<string, HistoryPoint>();
    for (const p of local?.[k] ?? []) if (p && typeof p.t === 'string') byTimestamp.set(p.t, p);
    for (const p of server?.[k] ?? []) if (p && typeof p.t === 'string') byTimestamp.set(p.t, p);
    const points = Array.from(byTimestamp.values()).sort((a, b) => a.t.localeCompare(b.t));
    out[k] = points.slice(-MODE_HISTORY_CAP);
  }
  return out;
}

export function buildProgressBlob(): ProgressBlob {
  if (!browser) return {};
  const stats: Record<string, unknown> = {};
  for (const k of STAT_KEYS) { const v = readJson(k); if (v) stats[k] = v; }
  return {
    loginDates:     get(loginDates),
    stats,
    countdownBests: countdownBests(),
    modeHistory:    readModeHistory(),
    courses:        (readJson(COURSE_PROGRESS_KEY) as Record<string, unknown> | null) ?? {},
    courseGames:    (readJson(COURSE_GAMES_KEY) as Record<string, string[]> | null) ?? {},
    courseResume:   readCourseResume(),
    reviewSchedule: { version: 1, concepts: get(reviewSchedule) },
    evidence:       readEvidence(),
    tactics:        tacticsProgressForSync(),
    modeRatings:    readRatings(),
    reviewAccounts: readReviewAccounts(),
    reviewProgress: readSnapshotStore(),
  };
}

// Generic union merge: arrays → de-duped union, numbers → max (cumulative stats &
// bests only grow), objects → merge keys recursively, scalars → prefer server.
// Exported for testing — this is the correctness-critical piece of cross-device sync.
export function mergeProgress(local: any, server: any): any {
  if (server === undefined || server === null) return local;
  if (local === undefined || local === null) return server;
  if (Array.isArray(local) && Array.isArray(server)) return Array.from(new Set([...local, ...server]));
  if (typeof local === 'number' && typeof server === 'number') return Math.max(local, server);
  if (typeof local === 'object' && typeof server === 'object' && !Array.isArray(local) && !Array.isArray(server)) {
    const out: Record<string, any> = { ...local };
    for (const k of Object.keys(server)) out[k] = mergeProgress(local[k], server[k]);
    return out;
  }
  return server;
}

function applyBlob(blob: ProgressBlob): void {
  if (!browser || !blob) return;
  if (Array.isArray(blob.loginDates)) loginDates.set(blob.loginDates);
  if (blob.stats) {
    for (const k of STAT_KEYS) {
      if (blob.stats[k]) { try { localStorage.setItem(k, JSON.stringify(blob.stats[k])); } catch { /* quota */ } }
    }
  }
  if (blob.countdownBests) {
    for (const [k, v] of Object.entries(blob.countdownBests)) {
      if (isBestKey(k) && typeof v === 'number') {
        const cur = parseInt(localStorage.getItem(k) ?? '');
        if (Number.isNaN(cur) || v > cur) localStorage.setItem(k, String(v));
      }
    }
  }
  if (blob.modeHistory && typeof blob.modeHistory === 'object') {
    try { localStorage.setItem(MODE_HISTORY_KEY, JSON.stringify(blob.modeHistory)); } catch { /* quota */ }
  }
  if (blob.courses && typeof blob.courses === 'object') {
    try { localStorage.setItem(COURSE_PROGRESS_KEY, JSON.stringify(blob.courses)); } catch { /* quota */ }
  }
  if (blob.courseGames && typeof blob.courseGames === 'object' && !Array.isArray(blob.courseGames)) {
    try { localStorage.setItem(COURSE_GAMES_KEY, JSON.stringify(blob.courseGames)); } catch { /* quota */ }
  }
  if (blob.courseResume && typeof blob.courseResume.href === 'string' && typeof blob.courseResume.at === 'string') {
    try { localStorage.setItem(COURSE_RESUME_KEY, JSON.stringify(blob.courseResume)); } catch { /* quota */ }
  }
  if (blob.reviewSchedule?.concepts && typeof blob.reviewSchedule.concepts === 'object') {
    replaceSchedule(blob.reviewSchedule.concepts);
  }
  if (Array.isArray(blob.evidence)) {
    replaceEvidence(blob.evidence);
  }
  if (blob.tactics && typeof blob.tactics === 'object') { replaceTacticsProgress(blob.tactics); clearGuestHandoff(); }
  if (blob.modeRatings && typeof blob.modeRatings === 'object') {
    try { localStorage.setItem(RATINGS_KEY, JSON.stringify(blob.modeRatings)); } catch { /* quota */ }
  }
  if (blob.reviewAccounts && typeof blob.reviewAccounts === 'object') {
    try { localStorage.setItem(REVIEW_ACCOUNTS_KEY, JSON.stringify(blob.reviewAccounts)); } catch { /* quota */ }
  }
  if (blob.reviewProgress && typeof blob.reviewProgress === 'object' && !Array.isArray(blob.reviewProgress)) {
    replaceSnapshotStore(blob.reviewProgress);
  }
  window.dispatchEvent(new CustomEvent('cc-progress-synced'));
}

/** Pull the server blob, union it with local, apply, and write the union back. */
export async function pullProgress(): Promise<void> {
  if (!browser) return;
  try {
    const { authedFetch } = await import('$lib/authedFetch');
    const res = await authedFetch('/api/progress');
    if (res.ok) {
      const body = await res.json();
      const server = body?.data;
      if (server && typeof server === 'object') {
        const local = buildProgressBlob();
        const merged = mergeProgress(local, server) as ProgressBlob;
        // mergeProgress's generic array handling can't correctly merge
        // {t,v} point arrays (no dedupe-by-timestamp, no re-cap) — replace
        // whatever it produced for this field with the dedicated merge.
        merged.modeHistory = mergeModeHistory(local.modeHistory ?? {}, server.modeHistory ?? {});
        merged.courseResume = mergeCourseResume(local.courseResume ?? null, server.courseResume ?? null);
        merged.reviewSchedule = mergeReviewSchedule(local.reviewSchedule, server.reviewSchedule);
        merged.evidence = mergeEvidence(local.evidence ?? [], server.evidence ?? []);
        merged.modeRatings = mergeModeRatings(local.modeRatings, server.modeRatings);
        merged.reviewAccounts = mergeReviewAccounts(local.reviewAccounts, server.reviewAccounts);
        merged.reviewProgress = mergeSnapshotStores(local.reviewProgress, server.reviewProgress);
        applyBlob(merged);
      }
    }
  } catch { /* offline / guest → keep local only */ }
  pulled = true;
  pushProgress(); // persist the merged union back to the server
}

/** Write the current progress to the server now (sign-out), skipping the debounce. */
export async function flushProgress(): Promise<void> {
  if (!browser || !pulled) return;
  if (pushTimer) { clearTimeout(pushTimer); pushTimer = null; }
  try {
    const { authedFetch } = await import('$lib/authedFetch');
    await authedFetch('/api/progress', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: buildProgressBlob() }),
    });
  } catch { /* offline: nothing more we can do before signing out */ }
}

// Everything in this browser that belongs to the signed-in account. It's
// all on the server (progress blob, profile, graded results), so signing
// out clears it: the next person on this browser shouldn't see it, and a
// different account signing in mustn't merge it into theirs. Device
// preferences (pieces, board theme, consent) stay.
const ACCOUNT_KEYS = [
  ...STAT_KEYS, ...BEST_KEYS, MODE_HISTORY_KEY, COURSE_PROGRESS_KEY, COURSE_RESUME_KEY, TACTICS_KEY, RATINGS_KEY, REVIEW_ACCOUNTS_KEY, REVIEW_PROGRESS_KEY, 'cc-last-report', DAILY_KEY, 'cc-report-games', 'cc-player-rating',
  'cc-review-schedule', 'cc-endgame-evidence', 'loginDates',
  'cc-journey-profile', 'cc-journey-focus', 'cc-endgame-estimate-history', 'cc-tier-celebrated',
  'cc_level_claimed_v1', 'xp-celebrate-baseline', COURSE_GAMES_KEY,
  'userId', 'userName', 'avatarPiece', 'customAvatarUrl', 'leaderboardOptIn', 'memberSince',
  'playerRating', 'puzzleStreak', 'lastVisited',
];

export function clearLocalProgress(): void {
  if (!browser) return;
  pulled = false;
  if (pushTimer) { clearTimeout(pushTimer); pushTimer = null; }
  try {
    const prefixed: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(COUNTDOWN_PREFIX)) prefixed.push(k);
    }
    for (const k of [...ACCOUNT_KEYS, ...prefixed]) localStorage.removeItem(k);
  } catch { /* storage unavailable */ }
}

/** Debounced write of the current progress to the server. No-op until pulled. */
export function pushProgress(): void {
  if (!browser || !pulled) return;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(async () => {
    try {
      const { authedFetch } = await import('$lib/authedFetch');
      await authedFetch('/api/progress', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: buildProgressBlob() }),
      });
    } catch { /* offline — localStorage already holds it */ }
  }, 1500);
}
