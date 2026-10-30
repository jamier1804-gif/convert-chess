// Practice-mode tablebase access. Reuses the existing runtime client
// ($lib/engine/tablebase.ts, the same Lichess API every other mode's
// defender uses) rather than duplicating the fetch/timeout plumbing —
// "local Syzygy first" only applies to the offline generation pipeline
// (see scripts/courses/lib/tablebase.mjs's header comment for why); the
// deployed app has no local Syzygy files to probe, so the browser always
// goes straight to the same tablebase API every other mode already relies
// on. Adds an in-memory per-session cache and a small request queue so
// rapid legal-move enumeration during grading can't burst the API.
//
// Cursed-win / blessed-loss are NOT treated as decisive here: a move that
// only wins by ignoring the 50-move rule is graded the same as a draw.

import { getTablebaseAll } from '$lib/engine/tablebase';

export type Verdict = 'win' | 'draw' | 'loss' | 'unknown';

export interface TablebaseLookup {
  verdict: Verdict;
  /** dtz: distance to zeroing after the move, when the tablebase gave one. */
  moves: { uci: string; verdict: Verdict; dtz?: number | null }[];
}

function normalizeCategory(category: string | null | undefined): Verdict {
  if (category === 'win') return 'win';
  if (category === 'loss') return 'loss';
  if (category === 'draw' || category === 'cursed-win' || category === 'blessed-loss') return 'draw';
  return 'unknown';
}

const cache = new Map<string, Promise<TablebaseLookup | null>>();

// Simple FIFO queue with a floor between requests actually hitting the
// network — cache hits skip the queue entirely.
let queueTail: Promise<void> = Promise.resolve();
const MIN_INTERVAL_MS = 120;

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const run = queueTail.then(fn);
  queueTail = run.then(
    () => new Promise((r) => setTimeout(r, MIN_INTERVAL_MS)),
    () => new Promise((r) => setTimeout(r, MIN_INTERVAL_MS)),
  );
  return run;
}

/** Looks up a position's WDL and every legal move's resulting WDL. Cached
 * per FEN for the lifetime of the page (failures are not cached); returns null on a lookup failure
 * (network error, timeout) — callers should show a "couldn't verify, try
 * again" state rather than silently failing the user. */
export function lookupPosition(fen: string, timeoutMs = 3000): Promise<TablebaseLookup | null> {
  const key = fen.split(' ').slice(0, 4).join(' ');
  const existing = cache.get(key);
  if (existing) return existing;

  const p = enqueue(async () => {
    const res = await getTablebaseAll(fen, timeoutMs);
    // Don't remember a failure: "try again" must make a fresh request.
    if (!res) { cache.delete(key); return null; }
    return {
      verdict: normalizeCategory(res.category),
      moves: res.moves.map((m) => ({ uci: m.uci, verdict: normalizeCategory(m.category), dtz: m.dtz ?? null })),
    };
  });
  cache.set(key, p);
  return p;
}

/** Clears the in-memory cache — mainly for tests. */
export function clearTablebaseCache(): void {
  cache.clear();
}
