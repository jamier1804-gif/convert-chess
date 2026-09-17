// The queue of positions a "replay your losses" session works through.
// Populated from the profile page after a Lichess import; read by /replay.
//
// Persisted to localStorage (same pattern as the mode stat blobs) so a refresh
// doesn't lose the session — the whole pitch is "come back and replay these."
// Not synced, not server-stored: these are the player's own game positions and
// we'd rather not be the custodian of them (see docs/game-import-scoping.md
// open question #4). Re-import to refresh.

import { browser } from '$app/environment';
import { writable, derived, get } from 'svelte/store';
import type { ReplayableEndgame } from './types';
import type { EndgameCategory } from '$lib/endgame/categories';

const KEY = 'cc-replay-session';

export interface ReplaySession {
  username: string;
  /** ISO timestamp of the import that produced this list. */
  importedAt: string;
  positions: ReplayableEndgame[];
  index: number;
  /** How many positions the player has cleared the "beat your result" bar on. */
  beaten: number;
  /**
   * The endgame category sorted to the front of the queue because the stats
   * page flagged it as the player's weakest — null when we had no signal and
   * just kept the import order. Drives the "from your weakest area" copy.
   */
  focusCategory: EndgameCategory | null;
  /** Where the session was started from, for the "back" link. */
  source: string;
}

function load(): ReplaySession | null {
  if (!browser) return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !Array.isArray(s.positions) || typeof s.index !== 'number') return null;
    // Tolerate sessions persisted before these fields existed.
    return {
      beaten: 0,
      focusCategory: null,
      ...s,
    } as ReplaySession;
  } catch {
    return null;
  }
}

function persist(s: ReplaySession | null) {
  if (!browser) return;
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage disabled — session stays in memory only */
  }
}

const session = writable<ReplaySession | null>(load());
session.subscribe(persist);

export const replaySession = { subscribe: session.subscribe };

/** Current position, or null when there's no session / it's finished. */
export const currentReplay = derived(session, ($s) =>
  $s && $s.index < $s.positions.length ? $s.positions[$s.index] : null,
);

export const replayProgress = derived(session, ($s) =>
  $s ? { done: $s.index, total: $s.positions.length } : { done: 0, total: 0 },
);

/** Session-level tally shown in the panel and on the result screen. */
export const replayScore = derived(session, ($s) =>
  $s
    ? { beaten: $s.beaten, done: $s.index, total: $s.positions.length, focusCategory: $s.focusCategory }
    : { beaten: 0, done: 0, total: 0, focusCategory: null as EndgameCategory | null },
);

export function startReplaySession(
  positions: ReplayableEndgame[],
  meta: { username: string; source?: string; focusCategory?: EndgameCategory | null },
) {
  const focus = meta.focusCategory ?? null;
  // Stable-sort the player's weakest category to the front so "replay your
  // losses" opens on the endings they actually need the work in.
  const ordered =
    focus && positions.some((p) => p.category === focus)
      ? positions
          .map((p, i) => ({ p, i }))
          .sort((a, b) => {
            const ra = a.p.category === focus ? 0 : 1;
            const rb = b.p.category === focus ? 0 : 1;
            return ra - rb || a.i - b.i;
          })
          .map((x) => x.p)
      : positions.slice();

  session.set({
    username: meta.username,
    importedAt: new Date().toISOString(),
    positions: ordered,
    index: 0,
    beaten: 0,
    focusCategory: ordered.some((p) => p.category === focus) ? focus : null,
    source: meta.source ?? '/profile',
  });
}

/** Count the current position as reclaimed (player beat their original result). */
export function markReplayBeaten() {
  const s = get(session);
  if (!s) return;
  session.set({ ...s, beaten: s.beaten + 1 });
}

/** Advance to the next position. Returns false when the session is done. */
export function advanceReplay(): boolean {
  const s = get(session);
  if (!s) return false;
  const next = s.index + 1;
  session.set({ ...s, index: Math.min(next, s.positions.length) });
  return next < s.positions.length;
}

export function clearReplaySession() {
  session.set(null);
}
