import { progressPersistenceEnabled } from '$lib/progressPersistence';

// The latest estimated endgame Elo in this browser, so the navbar can show
// it on pages that don't load the journey. The real history (and "this
// week" change) is rebuilt from server-graded positions: see
// estimateHistory in estimate.ts.

const KEY = 'cc-endgame-estimate-history';
const MAX_ENTRIES = 60;

export interface StoredEstimate { at: string; elo: number }

function read(): StoredEstimate[] {
  if (!progressPersistenceEnabled()) return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((p) => typeof p?.elo === 'number' && typeof p?.at === 'string' && !Number.isNaN(Date.parse(p.at)))
      : [];
  } catch {
    return [];
  }
}

/** Record the current estimate (only when it changed) and return the history. */
export function recordEstimate(elo: number, now = new Date()): StoredEstimate[] {
  if (!progressPersistenceEnabled()) return [];
  const history = read();
  if (history.at(-1)?.elo === elo) return history;
  const next = [...history, { at: now.toISOString(), elo }].slice(-MAX_ENTRIES);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('cc-estimate-updated'));
  } catch { /* storage disabled */ }
  return next;
}

export function latestEstimate(): number | null {
  return read().at(-1)?.elo ?? null;
}
