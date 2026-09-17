// The homepage's stored endgame diagnosis.
//
// Same philosophy as replayStore: localStorage only (key below), not synced,
// not server-stored — it's an analysis of the player's own games and we'd
// rather not be its custodian. Re-analyze to refresh. Read on the homepage to
// decide between the "connect your account" hero and the diagnosis hero.

import { browser } from '$app/environment';
import { writable } from 'svelte/store';
import type { AccountAnalysis } from './index';
import type { ReplayableEndgame, UnexplainedLoss } from './types';

const KEY = 'cc-endgame-diagnosis';

/** The server payload + the client's blunder-sweep results + when we stored it. */
export interface StoredDiagnosis extends Omit<AccountAnalysis, 'sweepCandidates'> {
  storedAt: string;
  /** Positions produced by the browser blunder sweep. */
  positions: ReplayableEndgame[];
  /** Losses/draws the sweep looked at but couldn't turn into a replay —
      classified, not dropped, so the diagnosis can account for every loss. */
  unexplained: UnexplainedLoss[];
  /** How many candidate games the sweep actually got through. */
  scanned: number;
  /** How many had a clean "was winning/holding, then blundered" moment. */
  blundersFound: number;
  /** Premium-only: the sweep across EVERY category, not just the weakest one
      `positions`/`unexplained` are scoped to. null on free tier (the sweep
      never ran wider than the weakest category, so there's nothing to show)
      or on a diagnosis stored before this existed — the "every loss,
      explained" page falls back to an upsell/re-analyze prompt either way. */
  full: { positions: ReplayableEndgame[]; unexplained: UnexplainedLoss[] } | null;
}

function load(): StoredDiagnosis | null {
  if (!browser) return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || typeof s.username !== 'string' || !s.diagnosis || !Array.isArray(s.positions)) {
      return null;
    }
    // Older stored diagnoses (pre-`unexplained` / pre-`full`) won't have these
    // fields — default them rather than nuke a still-otherwise-valid cache.
    if (!Array.isArray(s.unexplained)) s.unexplained = [];
    if (!s.full || !Array.isArray(s.full.positions)) s.full = null;
    return s as StoredDiagnosis;
  } catch {
    return null;
  }
}

function persist(s: StoredDiagnosis | null) {
  if (!browser) return;
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage disabled — store stays in memory only */
  }
}

const store = writable<StoredDiagnosis | null>(load());
store.subscribe(persist);

export const diagnosis = { subscribe: store.subscribe };

export function saveDiagnosis(
  a: AccountAnalysis,
  positions: ReplayableEndgame[],
  unexplained: UnexplainedLoss[],
  meta: { scanned: number; blundersFound: number },
  full: { positions: ReplayableEndgame[]; unexplained: UnexplainedLoss[] } | null = null,
) {
  const { sweepCandidates: _drop, ...rest } = a;
  store.set({ ...rest, positions, unexplained, full, ...meta, storedAt: new Date().toISOString() });
}

export function clearDiagnosis() {
  store.set(null);
}
