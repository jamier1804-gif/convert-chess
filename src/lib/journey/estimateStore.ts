import { progressPersistenceEnabled } from '$lib/progressPersistence';
import { DEFAULT_RATED_SUBJECT, type SubjectId } from '$lib/redesign/subjects';

// The latest estimated level in this browser, so the navbar can show
// it on pages that don't load the journey. The real history (and "this
// week" change) is rebuilt from server-graded positions: see
// estimateHistory in estimate.ts.

const KEY = 'cc-endgame-estimate-history';
// Endgames keeps the original key, so levels saved before subjects still read;
// every other subject has its own.
const keyFor = (subject: SubjectId) => (subject === DEFAULT_RATED_SUBJECT ? KEY : `${KEY}:${subject}`);
const MAX_ENTRIES = 60;

export interface StoredEstimate { at: string; elo: number }

function read(subject: SubjectId = DEFAULT_RATED_SUBJECT): StoredEstimate[] {
  if (!progressPersistenceEnabled()) return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(keyFor(subject)) ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((p) => typeof p?.elo === 'number' && typeof p?.at === 'string' && !Number.isNaN(Date.parse(p.at)))
      : [];
  } catch {
    return [];
  }
}

/** Record the current estimate (only when it changed) and return the history. */
export function recordEstimate(elo: number, now = new Date(), subject: SubjectId = DEFAULT_RATED_SUBJECT): StoredEstimate[] {
  if (!progressPersistenceEnabled()) return [];
  const history = read(subject);
  if (history.at(-1)?.elo === elo) return history;
  const next = [...history, { at: now.toISOString(), elo }].slice(-MAX_ENTRIES);
  try {
    localStorage.setItem(keyFor(subject), JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('cc-estimate-updated', { detail: { subject } }));
  } catch { /* storage disabled */ }
  return next;
}

export function latestEstimate(subject: SubjectId = DEFAULT_RATED_SUBJECT): number | null {
  return read(subject).at(-1)?.elo ?? null;
}
