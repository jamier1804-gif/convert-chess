// Browser side of positions from the player's games: API calls, and the
// scan itself — pull the linked account's recent games, check their
// endgames with the local engine, and save the slips that were found.

import { get } from 'svelte/store';
import { authedFetch } from '$lib/authedFetch';
import { currentUser } from '$lib/stores/auth';
import { getSharedStockfish } from '$lib/engine/sharedStockfish';
import { createStockfishClient, type StockfishClient } from '$lib/engine/stockfishClient';
import { sweepEndgames } from '$lib/import/blunderScan';
import type { EndgameSweepCandidate } from '$lib/import/types';
import { gamePositionFrom, mergeResult, selectPositions, unbeatenPositions } from './build';
import { accountKey, candidateId, clearScanProgress, loadScanProgress, saveScanProgress } from './scanCache';
import { AUTO_RESCAN_DAYS, type GamePosition, type LinkedAccount, type MyGames } from './types';

export class ScanError extends Error {
  constructor(public code: 'user_not_found' | 'rate_limited' | 'fetch_failed' | 'save_failed' | 'premium_required') {
    super(code);
  }
}

export interface MyGamesState {
  games: MyGames | null;
  /** Premium, or a Free account that has not saved its one sample yet. */
  canScan: boolean;
  premium: boolean;
  additionalCount: number;
}

// One fetch per signed-in user, shared by every caller; replaced when the
// positions change.
let current: Promise<MyGamesState> | null = null;
let currentFor: string | null = null;

/** The linked account, its positions, and whether a (re)scan is allowed. */
export function fetchMyGamesState(): Promise<MyGamesState> {
  const userId = get(currentUser)?.id ?? null;
  if (!userId) return Promise.resolve({ games: null, canScan: false, premium: false, additionalCount: 0 });
  if (currentFor !== userId) { current = null; currentFor = userId; }
  current ??= authedFetch('/api/my-games')
    .then(async (res) => {
      if (!res.ok) return { games: null, canScan: false, premium: false, additionalCount: 0 };
      const body = await res.json();
      return { games: body.games ?? null, canScan: !!body.canScan, premium: !!body.premium, additionalCount: Number(body.additionalCount) || 0 };
    })
    .catch(() => {
      current = null;
      return { games: null, canScan: false, premium: false, additionalCount: 0 };
    });
  return current;
}

/** The player's linked account and positions, or null if none is linked. */
export async function fetchMyGames(): Promise<MyGames | null> {
  return (await fetchMyGamesState()).games;
}

async function setCurrent(games: MyGames | null): Promise<void> {
  const previous = current ? await current : null;
  current = Promise.resolve({ games, canScan: previous?.canScan ?? false, premium: previous?.premium ?? false, additionalCount: previous?.additionalCount ?? 0 });
}

const RESULT_RETRY_DELAY_MS = 500;

/** A 4xx other than 408/429 (e.g. 404 "position not found") won't succeed on retry. */
function isRetryableStatus(status: number): boolean {
  return status >= 500 || status === 408 || status === 429;
}

async function postResult(games: MyGames, positionId: string, correct: boolean): Promise<Response> {
  return authedFetch('/api/my-games/result', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: games.id, positionId, correct }),
  });
}

/** Record a run's attempt at one position. Updates the local copy at once. */
export async function recordGameResult(games: MyGames, positionId: string, correct: boolean): Promise<MyGames> {
  const updated = { ...games, results: { ...games.results, [positionId]: mergeResult(games.results[positionId], correct) } };
  void setCurrent(updated);
  let status: number | 'network_error' | undefined;
  try {
    const res = await postResult(games, positionId, correct);
    if (res.ok) return updated;
    status = res.status;
    if (!isRetryableStatus(status)) return updated;
  } catch {
    status = 'network_error';
  }
  await new Promise((resolve) => setTimeout(resolve, RESULT_RETRY_DELAY_MS));
  try {
    const res = await postResult(games, positionId, correct);
    if (res.ok) return updated;
    status = res.status;
  } catch {
    status = 'network_error';
  }
  // The local copy still moves on; the server copy catches up next attempt.
  console.warn('[my-games] result not saved', status);
  return updated;
}

/** Forget the linked account and every position found in it. */
export async function disconnectGames(): Promise<boolean> {
  const res = await authedFetch('/api/my-games', { method: 'DELETE' }).catch(() => null);
  if (!res?.ok) return false;
  await setCurrent(null);
  clearScanProgress();
  return true;
}

async function importGames(account: LinkedAccount): Promise<{ gamesPulled: number; candidates: EndgameSweepCandidate[] }> {
  const res = await authedFetch('/api/import/games', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(account),
  });
  if (!res.ok) {
    const code = (await res.json().catch(() => null))?.error;
    throw new ScanError(code === 'user_not_found' || code === 'rate_limited' ? code : 'fetch_failed');
  }
  const body = await res.json();
  return { gamesPulled: Number(body.gamesPulled) || 0, candidates: body.candidates ?? [] };
}

export type ScanStage = 'games' | 'scan' | 'save';
type OnProgress = (stage: ScanStage, done?: number, total?: number) => void;

// Long enough to check every endgame of an active player on a phone's
// engine (the 45s default cut real scans off part-way, under-reporting).
const SCAN_TIME_BUDGET_MS = 150_000;

export interface FoundSlips {
  /** Every slip found, worst first. */
  found: GamePosition[];
  /** Endgames in the recent games, how many were checked, and the games they came from. */
  endgames: number;
  checked: number;
  gamesPulled: number | null;
}

export interface FindSlipsOptions {
  engine?: StockfishClient;
  /** Stop checking after this long (the rest stay cached for the next scan). */
  timeBudgetMs?: number;
  /** Called with the running count as each slip is found. */
  onFound?: (count: number) => void;
}

/**
 * Fetch the account's recent games and find the endgames where the player
 * was winning, or holding a draw, and let it go. Progress is cached in the
 * browser, so a later scan of the same account (the free scan, then the
 * profile once they sign up) picks up where this one stopped.
 */
export async function findSlips(
  account: LinkedAccount,
  onProgress: OnProgress = () => {},
  { engine, timeBudgetMs = SCAN_TIME_BUDGET_MS, onFound }: FindSlipsOptions = {},
): Promise<FoundSlips> {
  const key = accountKey(account.platform, account.username, account.speeds);
  const progress = loadScanProgress(key) ?? { account: key, savedAt: Date.now(), candidates: [], scanned: {} };
  onProgress('games');
  if (!progress.candidates.length) {
    const imported = await importGames(account);
    progress.candidates = imported.candidates;
    progress.gamesPulled = imported.gamesPulled;
    saveScanProgress(progress);
  }
  const candidates = progress.candidates;

  const todo = candidates.filter((c) => !(candidateId(c) in progress.scanned));
  const already = candidates.length - todo.length;
  if (todo.length) {
    onProgress('scan', already, candidates.length);
    let client = engine;
    if (!client) {
      const shared = getSharedStockfish();
      await shared.ready;
      client = shared.client;
    }
    await sweepEndgames(todo, client, {
      timeBudgetMs,
      onProgress: (done) => onProgress('scan', already + done, candidates.length),
      onScanned: (i, found) => {
        progress.scanned[candidateId(todo[i])] = found;
        if (found) onFound?.(Object.values(progress.scanned).filter(Boolean).length);
        progress.savedAt = Date.now();
        saveScanProgress(progress);
      },
    });
  }
  const found = candidates
    .map((c) => progress.scanned[candidateId(c)])
    .filter((r): r is NonNullable<typeof r> => !!r)
    .map(gamePositionFrom)
    .filter((d): d is GamePosition => !!d);
  const checked = candidates.filter((c) => candidateId(c) in progress.scanned).length;
  return { found: selectPositions([], found, Number.POSITIVE_INFINITY), endgames: candidates.length, checked, gamesPulled: progress.gamesPulled ?? null };
}

/**
 * Scan the account's recent games and save what was found, keeping any
 * unbeaten positions from the previous scan. Progress is cached in the
 * browser, so leaving the page mid-scan picks up where it stopped.
 */
export async function scanMyGames(
  account: LinkedAccount,
  previous: MyGames | null,
  onProgress: OnProgress = () => {},
  engine?: StockfishClient,
): Promise<{ games: MyGames; found: number; endgames: number }> {
  const { found, endgames } = await findSlips(account, onProgress, { engine });
  // A different account's positions don't carry over.
  const sameAccount = previous?.account
    && previous.account.platform === account.platform
    && previous.account.username.toLowerCase() === account.username.toLowerCase();
  // Positions already beaten don't come back when a rescan finds them again.
  const beaten = new Set(sameAccount ? Object.entries(previous.results).filter(([, r]) => r.correct).map(([id]) => id) : []);
  const positions = selectPositions(sameAccount ? unbeatenPositions(previous) : [], found.filter((d) => !beaten.has(d.id)));

  onProgress('save');
  const res = await authedFetch('/api/my-games', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...account, positions }),
  });
  if (res.status === 403) throw new ScanError('premium_required');
  if (!res.ok) throw new ScanError('save_failed');
  clearScanProgress();
  const body = await res.json();
  const games: MyGames = body.games;
  current = Promise.resolve({ games, canScan: !!body.canScan, premium: !!body.premium, additionalCount: Number(body.additionalCount) || 0 });
  return { games, found: found.length, endgames };
}

/** True once the last scan is old enough for the automatic rescan. */
export function rescanDue(games: Pick<MyGames, 'scannedAt'>, now: Date = new Date()): boolean {
  return now.getTime() - Date.parse(games.scannedAt) >= AUTO_RESCAN_DAYS * 86_400_000;
}

let autoRun: Promise<MyGames | null> | null = null;

/**
 * Premium: rescan the linked account in the background once the last scan
 * is AUTO_RESCAN_DAYS old, so the positions are always recent mistakes. Runs
 * on the player's own device with its own engine, so it never queues behind
 * a game they're playing. Resolves to the new scan, or null. Never throws.
 */
export function autoRescan(): Promise<MyGames | null> {
  autoRun ??= (async () => {
    const { games, canScan } = await fetchMyGamesState();
    if (!games?.account || !canScan || !rescanDue(games)) return null;
    const engine = createStockfishClient();
    try {
      await engine.init();
      return (await scanMyGames(games.account, games, () => {}, engine)).games;
    } catch {
      return null;
    } finally {
      engine.destroy();
    }
  })().finally(() => { autoRun = null; });
  return autoRun;
}
