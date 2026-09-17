// A trail of past diagnosis snapshots, so the homepage can say "you were at
// 100% two weeks ago, now you're at 71%" instead of only ever showing a
// single point-in-time verdict.
//
// Same philosophy as diagnosisStore: localStorage only, per-device, capped —
// this is a convenience trend line, not a record of truth. Losing it just
// means the next re-analysis starts a fresh trail.

import { browser } from '$app/environment';
import { writable } from 'svelte/store';
import type { CategoryDiagnosis } from './diagnose';
import type { EndgameCategory } from '$lib/endgame/categories';

const KEY = 'cc-endgame-diagnosis-history';
/** Keep only the most recent N snapshots (per device) — this is a trend line,
    not an archive. */
const MAX_SNAPSHOTS = 12;

export interface DiagnosisSnapshot {
  storedAt: string;
  username: string;
  categories: CategoryDiagnosis[];
}

function load(): DiagnosisSnapshot[] {
  if (!browser) return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const s = JSON.parse(raw);
    return Array.isArray(s) ? s : [];
  } catch {
    return [];
  }
}

function persist(snapshots: DiagnosisSnapshot[]) {
  if (!browser) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(snapshots));
  } catch {
    /* storage disabled — history stays in memory only for this session */
  }
}

const store = writable<DiagnosisSnapshot[]>(load());
store.subscribe(persist);

export const diagnosisHistory = { subscribe: store.subscribe };

/** Record today's per-category numbers. Call once per completed analysis,
    after `saveDiagnosis` — this snapshot becomes tomorrow's "before". */
export function recordSnapshot(username: string, categories: CategoryDiagnosis[]) {
  store.update((snapshots) => {
    const next = [...snapshots, { storedAt: new Date().toISOString(), username, categories }];
    return next.length > MAX_SNAPSHOTS ? next.slice(next.length - MAX_SNAPSHOTS) : next;
  });
}

/**
 * The most recent snapshot STRICTLY BEFORE `beforeIso` for this username that
 * has a real (non-null) loss rate for `category` — i.e. an honest "before" to
 * compare today's number against. Skips snapshots without enough data for
 * the category rather than compare against a meaningless null.
 */
export function previousCategoryStat(
  snapshots: DiagnosisSnapshot[],
  username: string,
  category: EndgameCategory,
  beforeIso: string,
): { stat: CategoryDiagnosis; storedAt: string } | null {
  const uname = username.trim().toLowerCase();
  const candidates = snapshots
    .filter((s) => s.username.trim().toLowerCase() === uname && s.storedAt < beforeIso)
    .sort((a, b) => (a.storedAt < b.storedAt ? 1 : -1)); // newest first

  for (const s of candidates) {
    const stat = s.categories.find((c) => c.category === category);
    if (stat && stat.enoughData && stat.lossRate != null) return { stat, storedAt: s.storedAt };
  }
  return null;
}
