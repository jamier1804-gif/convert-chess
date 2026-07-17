// Cross-device sync for the progress + stats that otherwise live only in
// localStorage: course/lesson progress, the minigame stat blobs, Countdown best
// scores, and login-day history. (Name / avatar / rating already sync via
// /api/profile; diagnosis, game reviews and daily-puzzle have their own tables.)
//
// On login we PULL the server blob, UNION it with whatever is in local storage
// (so a device with pre-existing local progress contributes, not overwrites),
// apply the result, and write it back. Thereafter any change debounce-PUSHes the
// current state. localStorage stays the offline/guest cache; the server is the
// cross-device source of truth.

import { get } from 'svelte/store';
import { browser } from '$app/environment';
import { completedDrills, practiceCompletedDrills, drillFailCounts, loginDates } from './progress';

// Minigame stat blobs kept as raw JSON under these localStorage keys.
const STAT_KEYS = ['sob-stats', 'td-stats', 'pe-stats', 'pyp-stats', 'survive-stats'];
const COUNTDOWN_PREFIX = 'countdown-best-';

let pulled = false;             // don't push until we've merged the server state in
let pushTimer: ReturnType<typeof setTimeout> | null = null;

function readJson(key: string): unknown {
  try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : null; } catch { return null; }
}

function countdownBests(): Record<string, number> {
  const out: Record<string, number> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(COUNTDOWN_PREFIX)) {
      const v = parseInt(localStorage.getItem(k) ?? '');
      if (!Number.isNaN(v)) out[k] = v;
    }
  }
  return out;
}

interface ProgressBlob {
  completedDrills?: string[];
  practiceCompletedDrills?: string[];
  drillFailCounts?: Record<string, number>;
  loginDates?: string[];
  stats?: Record<string, unknown>;
  countdownBests?: Record<string, number>;
}

export function buildProgressBlob(): ProgressBlob {
  if (!browser) return {};
  const stats: Record<string, unknown> = {};
  for (const k of STAT_KEYS) { const v = readJson(k); if (v) stats[k] = v; }
  return {
    completedDrills:         get(completedDrills),
    practiceCompletedDrills: get(practiceCompletedDrills),
    drillFailCounts:         get(drillFailCounts),
    loginDates:              get(loginDates),
    stats,
    countdownBests:          countdownBests(),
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
  if (Array.isArray(blob.completedDrills)) completedDrills.set(blob.completedDrills);
  if (Array.isArray(blob.practiceCompletedDrills)) practiceCompletedDrills.set(blob.practiceCompletedDrills);
  if (blob.drillFailCounts && typeof blob.drillFailCounts === 'object') drillFailCounts.set(blob.drillFailCounts);
  if (Array.isArray(blob.loginDates)) loginDates.set(blob.loginDates);
  if (blob.stats) {
    for (const k of STAT_KEYS) {
      if (blob.stats[k]) { try { localStorage.setItem(k, JSON.stringify(blob.stats[k])); } catch { /* quota */ } }
    }
  }
  if (blob.countdownBests) {
    for (const [k, v] of Object.entries(blob.countdownBests)) {
      if (k.startsWith(COUNTDOWN_PREFIX) && typeof v === 'number') {
        const cur = parseInt(localStorage.getItem(k) ?? '');
        if (Number.isNaN(cur) || v > cur) localStorage.setItem(k, String(v));
      }
    }
  }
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
        applyBlob(mergeProgress(buildProgressBlob(), server) as ProgressBlob);
      }
    }
  } catch { /* offline / guest → keep local only */ }
  pulled = true;
  pushProgress(); // persist the merged union back to the server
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
