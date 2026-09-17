// Lightweight per-mode score history, kept in localStorage alongside the other
// arcade stats. Each game appends one data point per completed session/run so
// the profile can plot that mode's progress over time. Cached locally, synced
// cross-device via $lib/stores/progressSync (see the pushProgress() call
// below) — capped so the synced blob can't grow unbounded.

import { browser } from '$app/environment';

const KEY = 'cc-mode-history';
const CAP = 60; // keep the most recent N points per mode — progressSync.ts must match this

export interface HistoryPoint {
  t: string; // ISO timestamp
  v: number; // the session's headline number (score, or accuracy %)
}

function readAll(): Record<string, HistoryPoint[]> {
  if (!browser) return {};
  try {
    const raw = localStorage.getItem(KEY);
    const obj = raw ? JSON.parse(raw) : {};
    return obj && typeof obj === 'object' ? obj : {};
  } catch {
    return {};
  }
}

/** Append one data point for a mode. Fire-and-forget; never throws. */
export function recordModeScore(gameKey: string, value: number): void {
  if (!browser || !Number.isFinite(value)) return;
  try {
    const all = readAll();
    const arr = Array.isArray(all[gameKey]) ? all[gameKey] : [];
    arr.push({ t: new Date().toISOString(), v: Math.round(value) });
    if (arr.length > CAP) arr.splice(0, arr.length - CAP);
    all[gameKey] = arr;
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage disabled — ignore */
    return;
  }
  // Every arcade mode calls this as its one common "a run/session just
  // finished" checkpoint, so it doubles as the trigger for a cross-device
  // sync push — otherwise these are plain localStorage writes that never
  // touch the reactive stores progressSync normally listens to, and would
  // silently never sync. No-op until logged in and pulled at least once.
  import('$lib/stores/progressSync').then(({ pushProgress }) => pushProgress()).catch(() => { /* ignore */ });
}

/** Read a mode's history, oldest first. */
export function readModeHistory(gameKey: string): HistoryPoint[] {
  const arr = readAll()[gameKey];
  return Array.isArray(arr) ? arr : [];
}
