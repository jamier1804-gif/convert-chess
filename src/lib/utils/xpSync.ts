// Centralised achievement sync + celebration detection.
//
// Achievement status used to be recomputed only when the profile page loaded,
// so a newly-earned achievement happened silently. This module lets ANY
// in-game completion flow recompute it and, by diffing against a per-session
// baseline, surface "Objective Complete!" celebrations the moment they happen.
//
// Flow:
//   • On app load (layout), call syncXpAndCelebrate({ silent: true }) once to
//     set the baseline to the user's currently-earned achievements (so
//     existing progress is NOT re-celebrated).
//   • After a game activity (drill complete, puzzle solved, …) call
//     syncXpAndCelebrate(). It POSTs the latest snapshot, diffs vs the
//     baseline, enqueues any newly-earned achievements, and updates the
//     baseline.
//   • <CelebrationOverlay> (mounted in the root layout) renders the queue.

import { get, writable } from 'svelte/store';
import { loginDates } from '$lib/stores/progress';
import { currentUser } from '$lib/stores/auth';
import { pushProgress } from '$lib/stores/progressSync';

// Best Endgame Rush ("mixed" Countdown) score across the three time limits,
// read straight from localStorage (keys: `countdown-best-mixed--<time>`).
function getMixedCountdownBest(): number {
  if (typeof localStorage === 'undefined') return 0;
  return Math.max(0, ...[60, 90, 120].map(t => {
    const v = localStorage.getItem(`countdown-best-mixed--${t}`);
    return v ? parseInt(v) : 0;
  }));
}

export type CelebrationEvent =
  { kind: 'achievement'; id: string; name: string; description: string; xp: number };

// FIFO queue of pending celebrations. The overlay shows the head, then dismisses.
export const celebrationQueue = writable<CelebrationEvent[]>([]);

export function dismissCelebration(): void {
  celebrationQueue.update(q => q.slice(1));
}

const BASELINE_KEY = 'xp-celebrate-baseline';
interface Baseline { earnedIds: string[] }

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
export function computeLoginStreak(dates: string[]): number {
  const set = new Set(dates);
  let count = 0;
  const d = new Date();
  if (!set.has(d.toDateString())) d.setDate(d.getDate() - 1);
  while (set.has(d.toDateString())) { count++; d.setDate(d.getDate() - 1); }
  return count;
}

// Build the exact stat snapshot /api/xp expects — the single source of truth so
// game pages don't each re-derive it. Reads the login-date store + the arcade
// mode stats cached in localStorage + the Endgame Rush best. Client-only.
function buildXpSnapshot() {
  const sob = readJson<{ totalCorrect?: number; bestStreak?: number }>('sob-stats');
  const mixedCountdownBest = getMixedCountdownBest();

  return {
    sobCorrect:        sob?.totalCorrect ?? 0,
    sobBestStreak:     sob?.bestStreak ?? 0,
    countdownBestMax:  mixedCountdownBest,
    mixedCountdownBest,
    loginStreak:       computeLoginStreak(get(loginDates)),
  };
}

/**
 * Recompute achievement status server-side and celebrate any newly-earned
 * achievement. Returns the raw payload (for callers that also want to
 * display it), or null on failure / when unauthenticated.
 *
 * @param opts.silent  Set/refresh the baseline WITHOUT celebrating — used on app
 *                     load so pre-existing progress isn't re-celebrated.
 */
export async function syncXpAndCelebrate(opts: {
  silent?: boolean;
  shouldCelebrate?: () => boolean;
} = {}): Promise<unknown | null> {
  if (typeof window === 'undefined') return null;
  // Guest progress is local. Avoid calling an authenticated endpoint because
  // authedFetch deliberately opens the sign-in modal on a 401, which would
  // otherwise interrupt the first game after a correct answer.
  if (!get(currentUser)) return null;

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

  const earned = (xpData?.achievements ?? []).filter((a: any) => a?.earned);
  const earnedIds: string[] = earned.map((a: any) => a.id);
  const baseline = readJson<Baseline>(BASELINE_KEY);

  // No baseline, an explicit silent sync, or a caller that has since been
  // destroyed → record where we are without surfacing a celebration on a
  // different page.
  if (!baseline || opts.silent || (opts.shouldCelebrate && !opts.shouldCelebrate())) {
    writeBaseline({ earnedIds });
    return xpData;
  }

  const events: CelebrationEvent[] = [];
  const prev = new Set(baseline.earnedIds);
  for (const a of earned) {
    if (!prev.has(a.id)) {
      events.push({ kind: 'achievement', id: a.id, name: a.name, description: a.description, xp: a.xp });
    }
  }
  if (events.length) celebrationQueue.update(q => [...q, ...events]);
  writeBaseline({ earnedIds });
  return xpData;
}

// Rate-limited variant for continuous-play modes (Safe or Blunder, Threat
// Detection, …) that update stats on EVERY answer. Runs immediately on the first
// call, then coalesces a burst of calls into a single trailing run — so we get
// prompt feedback without firing an /api/xp request per move.
let throttleTimer: ReturnType<typeof setTimeout> | null = null;
let lastRun = 0;
let throttleGeneration = 0;
const THROTTLE_MS = 8000;

function runThrottledSync(generation: number): void {
  void syncXpAndCelebrate({ shouldCelebrate: () => generation === throttleGeneration });
}

export function syncXpAndCelebrateThrottled(): void {
  if (typeof window === 'undefined') return;
  const elapsed = Date.now() - lastRun;
  if (elapsed >= THROTTLE_MS) {
    lastRun = Date.now();
    runThrottledSync(throttleGeneration);
  } else if (!throttleTimer) {
    const generation = throttleGeneration;
    throttleTimer = setTimeout(() => {
      throttleTimer = null;
      lastRun = Date.now();
      runThrottledSync(generation);
    }, THROTTLE_MS - elapsed);
  }
}

/** Cancel trailing/in-flight celebration work when its game page is left. */
export function cancelXpCelebrationThrottle(): void {
  throttleGeneration++;
  if (throttleTimer) clearTimeout(throttleTimer);
  throttleTimer = null;
  lastRun = 0;
}
