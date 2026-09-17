// Records when the player last finished the replay-your-mistakes set — the
// completion signal behind the homepage's first plan card. (The second card,
// training, is graded on mastery instead; see mastery.ts.)
//
// localStorage only (works signed-out), same custody stance as the diagnosis /
// replay stores. A task counts as done when its timestamp here is newer than
// the diagnosis's `storedAt`, so re-analyzing naturally resets both cards
// without any extra bookkeeping.

import { browser } from '$app/environment';
import { writable } from 'svelte/store';
const KEY = 'cc-pack-runs';

/** `{ "<task key>": ISO timestamp of the last completion }`. */
export type PackRunMap = Record<string, string>;

function load(): PackRunMap {
  if (!browser) return {};
  try {
    const raw = localStorage.getItem(KEY);
    const v = raw ? JSON.parse(raw) : null;
    return v && typeof v === 'object' ? (v as PackRunMap) : {};
  } catch {
    return {};
  }
}

const store = writable<PackRunMap>(load());
store.subscribe((v) => {
  if (!browser) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* quota / disabled — in-memory only */
  }
});

export const packRuns = { subscribe: store.subscribe };

/** Key for "replayed every mistake we found for this account". */
export const replayKey = (username: string) => `replay:${username}`;

function mark(key: string) {
  store.update((m) => ({ ...m, [key]: new Date().toISOString() }));
}

export function recordReplayComplete(username: string) {
  mark(replayKey(username));
}

/** True when `key` was completed after `since` (an ISO timestamp). */
export function doneSince(map: PackRunMap, key: string, since: string | undefined): boolean {
  if (!since) return false;
  const ts = map[key];
  return !!ts && ts > since;
}
