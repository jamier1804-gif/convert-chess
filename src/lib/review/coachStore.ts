// The coach's records, kept in this browser beside the per-game summaries
// (cache.ts), so a review builds up over visits and the plan on the homepage
// can be worked out without the engine.
import type { GameRecord } from './coach';

const KEY = 'cc-review-coach-v1';
const MAX_GAMES = 300;

type Stored = Record<string, GameRecord>;

function read(): Stored {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Stored) : {};
  } catch {
    return {};
  }
}

export function loadRecords(): Map<string, GameRecord> {
  return new Map(Object.entries(read()).filter(([, r]) => r && Array.isArray(r.m)));
}

export function saveRecord(key: string, record: GameRecord): void {
  try {
    const all = read();
    all[key] = record;
    const keys = Object.keys(all);
    if (keys.length > MAX_GAMES) keys.sort((a, b) => all[a].t - all[b].t).slice(0, keys.length - MAX_GAMES).forEach((k) => delete all[k]);
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch { /* storage full or unavailable: the next review fills it in again */ }
}

/** The games in the player's latest coach report, so the trainers drill this player's games, not every game this browser has graded. */
export const REPORT_GAMES_KEY = 'cc-report-games';

export function saveReportGames(keys: string[]): void {
  try { localStorage.setItem(REPORT_GAMES_KEY, JSON.stringify(keys)); } catch { /* storage unavailable */ }
}

/** The records of the latest report's games, or every record when no report has been kept. */
export function loadReportRecords(): Map<string, GameRecord> {
  const all = loadRecords();
  try {
    const keys = JSON.parse(localStorage.getItem(REPORT_GAMES_KEY) ?? 'null');
    if (Array.isArray(keys)) {
      const mine = new Map(keys.filter((k) => all.has(k)).map((k) => [k, all.get(k)!] as const));
      if (mine.size) return mine;
    }
  } catch { /* fall back to every record */ }
  return all;
}
