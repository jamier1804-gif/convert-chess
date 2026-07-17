// Centralised XP sync + celebration detection.
//
// XP/level used to be recomputed only when the profile page loaded, so a level-up
// or a newly-earned achievement happened silently. This module lets ANY in-game
// completion flow recompute XP and, by diffing against a per-session baseline,
// surface "Level Up!" / "Objective Complete!" celebrations the moment they happen.
//
// Flow:
//   • On app load (layout), call syncXpAndCelebrate({ silent: true }) once to set
//     the baseline to the user's current level + earned achievements (so existing
//     progress is NOT re-celebrated).
//   • After a game activity (drill complete, puzzle solved, …) call
//     syncXpAndCelebrate(). It POSTs the latest snapshot, diffs vs the baseline,
//     enqueues any level-ups / new achievements, and updates the baseline.
//   • <CelebrationOverlay> (mounted in the root layout) renders the queue.

import { get, writable } from 'svelte/store';
import { completedDrills, practiceCompletedDrills, loginDates } from '$lib/stores/progress';
import { pushProgress } from '$lib/stores/progressSync';
import { courses } from '$lib/data/courses';
import {
  courseNonPracticeDrillIds,
  coursePracticeLevel,
  getCountdownBest,
  getMixedCountdownBest,
} from '$lib/utils/courseProgress';

export type CelebrationEvent =
  | { kind: 'levelup'; level: number }
  | { kind: 'achievement'; id: string; name: string; description: string; xp: number };

// FIFO queue of pending celebrations. The overlay shows the head, then dismisses.
export const celebrationQueue = writable<CelebrationEvent[]>([]);

export function dismissCelebration(): void {
  celebrationQueue.update(q => q.slice(1));
}

const BASELINE_KEY = 'xp-celebrate-baseline';
interface Baseline { level: number; earnedIds: string[] }

function readJson<T>(key: string): T | null {
  if (typeof localStorage === 'undefined') return null;
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try { return JSON.parse(raw) as T; } catch { return null; }
}

function writeBaseline(b: Baseline): void {
  if (typeof localStorage !== 'undefined') {
    try { localStorage.setItem(BASELINE_KEY, JSON.stringify(b)); } catch { /* quota — ignore */ }
  }
}

// Same consecutive-day streak the profile computes from the login-date set.
function computeLoginStreak(dates: string[]): number {
  const set = new Set(dates);
  let count = 0;
  const d = new Date();
  if (!set.has(d.toDateString())) d.setDate(d.getDate() - 1);
  while (set.has(d.toDateString())) { count++; d.setDate(d.getDate() - 1); }
  return count;
}

// Build the exact stat snapshot /api/xp expects — the single source of truth so
// game pages don't each re-derive it. Reads the progress stores + the mode stats
// cached in localStorage + the countdown bests. Client-only.
function buildXpSnapshot() {
  const drills = get(completedDrills);
  const practice = get(practiceCompletedDrills);
  const sob = readJson<{ totalCorrect?: number; bestStreak?: number }>('sob-stats');
  const td = readJson<{ totalCorrect?: number; bestStreak?: number }>('td-stats');
  const pe = readJson<{ fullyCorrect?: number; bestStreak?: number }>('pe-stats');

  const completedCourseIds = courses
    .filter(c => {
      const ids = courseNonPracticeDrillIds(c.id);
      return ids.length > 0 && ids.every(id => drills.includes(id));
    })
    .map(c => c.id);

  const perCourseBest = courses.reduce((sum, c) => {
    const pl = coursePracticeLevel(c.id);
    return sum + (pl ? (getCountdownBest(c.id, pl.id) ?? 0) : 0);
  }, 0);
  const mixedCountdownBest = getMixedCountdownBest() ?? 0;
  const courseBests = courses.map(c => {
    const pl = coursePracticeLevel(c.id);
    return pl ? (getCountdownBest(c.id, pl.id) ?? 0) : 0;
  });

  return {
    completedDrills:    drills.length,
    practiceDrills:     practice.length,
    sobCorrect:         sob?.totalCorrect ?? 0,
    tdCorrect:          td?.totalCorrect ?? 0,
    peFullyCorrect:     pe?.fullyCorrect ?? 0,
    sobBestStreak:      sob?.bestStreak ?? 0,
    tdBestStreak:       td?.bestStreak ?? 0,
    peBestStreak:       pe?.bestStreak ?? 0,
    countdownBestTotal: mixedCountdownBest + perCourseBest,
    countdownBestMax:   Math.max(0, mixedCountdownBest, ...courseBests),
    mixedCountdownBest,
    loginStreak:        computeLoginStreak(get(loginDates)),
    completedCourseIds,
  };
}

/**
 * Recompute XP server-side and celebrate any level-up / new achievement.
 * Returns the raw XP payload (for callers that also want to display it), or null
 * on failure / when unauthenticated.
 *
 * @param opts.silent  Set/refresh the baseline WITHOUT celebrating — used on app
 *                     load so pre-existing progress isn't re-celebrated.
 */
export async function syncXpAndCelebrate(opts: { silent?: boolean } = {}): Promise<unknown | null> {
  if (typeof window === 'undefined') return null;

  let xpData: any;
  try {
    const { authedFetch } = await import('$lib/authedFetch');
    const res = await authedFetch('/api/xp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildXpSnapshot()),
    });
    if (!res.ok) return null; // 401 (guest) / error → nothing to celebrate
    xpData = await res.json();
  } catch {
    return null;
  }

  // The caller updates a minigame stat (sob/td/pe) or a Countdown best in
  // localStorage right before syncing — mirror that to the cross-device store too.
  pushProgress();

  const level: number = xpData?.progress?.level ?? 1;
  const earned = (xpData?.achievements ?? []).filter((a: any) => a?.earned);
  const earnedIds: string[] = earned.map((a: any) => a.id);
  const baseline = readJson<Baseline>(BASELINE_KEY);

  // No baseline yet, or an explicit silent sync → just record where we are.
  if (!baseline || opts.silent) {
    writeBaseline({ level, earnedIds });
    return xpData;
  }

  const events: CelebrationEvent[] = [];
  if (level > baseline.level) events.push({ kind: 'levelup', level });
  const prev = new Set(baseline.earnedIds);
  for (const a of earned) {
    if (!prev.has(a.id)) {
      events.push({ kind: 'achievement', id: a.id, name: a.name, description: a.description, xp: a.xp });
    }
  }
  if (events.length) celebrationQueue.update(q => [...q, ...events]);
  writeBaseline({ level, earnedIds });
  return xpData;
}

// Rate-limited variant for continuous-play modes (Safe or Blunder, Threat
// Detection, …) that update stats on EVERY answer. Runs immediately on the first
// call, then coalesces a burst of calls into a single trailing run — so we get
// prompt feedback without firing an /api/xp request per move.
let throttleTimer: ReturnType<typeof setTimeout> | null = null;
let lastRun = 0;
const THROTTLE_MS = 8000;

export function syncXpAndCelebrateThrottled(): void {
  if (typeof window === 'undefined') return;
  const elapsed = Date.now() - lastRun;
  if (elapsed >= THROTTLE_MS) {
    lastRun = Date.now();
    void syncXpAndCelebrate();
  } else if (!throttleTimer) {
    throttleTimer = setTimeout(() => {
      throttleTimer = null;
      lastRun = Date.now();
      void syncXpAndCelebrate();
    }, THROTTLE_MS - elapsed);
  }
}
