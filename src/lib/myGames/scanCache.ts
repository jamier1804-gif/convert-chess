// Scan progress kept in the browser while the player's games are scanned,
// so leaving the page mid-scan doesn't throw the work away: the fetched games
// and every game already scanned are saved as they finish, and the next scan
// of the same account picks up from there. Cleared once the scan is saved.

import type { EndgameSweepCandidate, ReplayableEndgame } from '$lib/import/types';

const KEY = 'cc-pack-scan';
/** Older progress is stale — they'll have played new games. */
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export interface ScanProgress {
  account: string;
  savedAt: number;
  candidates: EndgameSweepCandidate[];
  /** Candidate id → what the scan found. The single-object union reads scans
   * cached by builds from before multiple findings per game. */
  scanned: Record<string, ReplayableEndgame[] | ReplayableEndgame | null>;
  /** How many recent games the candidates came from (newer saves only). */
  gamesPulled?: number;
}

export function accountKey(platform: string, username: string, speeds: readonly string[]): string {
  return `${platform}:${username.trim().toLowerCase()}:${[...speeds].sort().join(',')}`;
}

export function candidateId(c: EndgameSweepCandidate): string {
  return `${c.game.url}#${c.entryPly}`;
}

export function loadScanProgress(account: string, now = Date.now()): ScanProgress | null {
  try {
    const raw = localStorage.getItem(KEY);
    const saved = raw ? (JSON.parse(raw) as ScanProgress) : null;
    if (!saved || saved.account !== account || now - saved.savedAt > MAX_AGE_MS) return null;
    if (!Array.isArray(saved.candidates) || !saved.scanned || typeof saved.scanned !== 'object') return null;
    return saved;
  } catch {
    return null;
  }
}

export function saveScanProgress(progress: ScanProgress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    /* storage full or blocked: the build still works, it just can't resume */
  }
}

export function clearScanProgress(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to clear */
  }
}

/** True when the saved scan still has endgames left to check. */
export function savedScanIncomplete(now = Date.now()): boolean {
  try {
    const raw = localStorage.getItem(KEY);
    const saved = raw ? (JSON.parse(raw) as ScanProgress) : null;
    if (!saved || now - saved.savedAt > MAX_AGE_MS || !Array.isArray(saved.candidates)) return false;
    return !saved.candidates.length || saved.candidates.some((c) => !(candidateId(c) in (saved.scanned ?? {})));
  } catch {
    return false;
  }
}

/** The account of an unfinished scan, if there's one to pick back up. */
export function unfinishedScan(now = Date.now()): { platform: string; username: string; speeds: string[] } | null {
  try {
    const raw = localStorage.getItem(KEY);
    const saved = raw ? (JSON.parse(raw) as ScanProgress) : null;
    if (!saved || now - saved.savedAt > MAX_AGE_MS) return null;
    const [platform, username, speeds] = saved.account.split(':');
    return platform && username ? { platform, username, speeds: (speeds ?? '').split(',').filter(Boolean) } : null;
  } catch {
    return null;
  }
}
