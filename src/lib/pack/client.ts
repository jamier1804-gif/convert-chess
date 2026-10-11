// Browser side of the focus: API calls, and building a new one — pull the
// player's games, scan them with the local engine, gather their site misses,
// diagnose the focus, and queue the lost endgames as rematches.

import { authedFetch } from '$lib/authedFetch';
import { classifyEndgame } from '$lib/endgame/categories';
import { GAME_BY_KEY, type GameKey } from '$lib/data/skills';
import { getSharedStockfish } from '$lib/engine/sharedStockfish';
import { sweepEndgames } from '$lib/import/blunderScan';
import type { EndgameSweepCandidate, Platform } from '$lib/import/types';
import type { PackSpeed } from '$lib/import';
import { loadDrillsByContent } from '$lib/training/drills';
import { carryOverDrills, diagnoseFocus, gameDrillFrom, selectRematches } from './build';
import { cacheResults } from './cache';
import { accountKey, candidateId, clearScanProgress, loadScanProgress, saveScanProgress } from './scanCache';
import type { PackDrill, PackResult, PointsLedger, SiteMiss, TrainingPack } from './types';

export interface PackAccount {
  platform: Platform;
  username: string;
  speeds: PackSpeed[];
}

export type BuildStage = 'games' | 'scan' | 'site' | 'focus' | 'save';

export class PackBuildError extends Error {
  constructor(public code: 'user_not_found' | 'rate_limited' | 'fetch_failed' | 'save_failed' | 'empty' | 'premium_required') {
    super(code);
  }
}

export async function fetchCurrentPack(): Promise<TrainingPack | null> {
  return (await fetchFocus()).pack;
}

/** The current focus plus the lifetime points ledger. */
export async function fetchFocus(): Promise<{ pack: TrainingPack | null; ledger: PointsLedger }> {
  const res = await authedFetch('/api/pack');
  if (!res.ok) throw new Error(`pack load failed (${res.status})`);
  const body = await res.json();
  return { pack: body.pack ?? null, ledger: body.ledger ?? { lost: 0, reclaimed: 0 } };
}

export async function recordPackResult(packId: string, drillId: string, correct: boolean): Promise<Record<string, PackResult> | null> {
  try {
    const res = await authedFetch('/api/pack/result', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ packId, drillId, correct }),
    });
    if (!res.ok) return null;
    const results: Record<string, PackResult> = (await res.json()).results;
    if (results) cacheResults(packId, results);
    return results ?? null;
  } catch {
    return null;
  }
}

export async function importGames(account: PackAccount): Promise<EndgameSweepCandidate[]> {
  const res = await authedFetch('/api/import/games', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(account),
  });
  if (!res.ok) {
    const code = (await res.json().catch(() => null))?.error;
    throw new PackBuildError(code === 'user_not_found' || code === 'rate_limited' ? code : 'fetch_failed');
  }
  return (await res.json()).candidates ?? [];
}

async function siteMissDrills(): Promise<PackDrill[]> {
  const res = await authedFetch('/api/pack/misses').catch(() => null);
  if (!res?.ok) return [];
  const misses: SiteMiss[] = (await res.json()).misses ?? [];
  return (await loadDrillsByContent(misses)).map(({ ref, drill }) => ({
    ...drill,
    meta: {
      source: 'site',
      category: ref.category ?? classifyEndgame(drill.fen),
      mode: GAME_BY_KEY[ref.gameKey as GameKey]?.name,
      missedAt: ref.missedAt ?? null,
    },
  }));
}

type OnProgress = (stage: BuildStage, done?: number, total?: number) => void;

/**
 * Pull the account's games and scan them with the local engine. Works signed
 * out, so a visitor can see what it finds before making an account. Progress
 * is cached in the browser, so a later buildPack() for the same account (say,
 * right after signing in) reuses it instead of scanning again.
 */
export async function scanGames(
  account: PackAccount,
  onProgress: OnProgress = () => {},
): Promise<{ candidates: EndgameSweepCandidate[]; games: PackDrill[] }> {
  const key = accountKey(account.platform, account.username, account.speeds);
  const progress = loadScanProgress(key) ?? { account: key, savedAt: Date.now(), candidates: [], scanned: {} };
  onProgress('games');
  if (!progress.candidates.length) {
    progress.candidates = await importGames(account);
    saveScanProgress(progress);
  }
  const candidates = progress.candidates;

  const todo = candidates.filter((c) => !(candidateId(c) in progress.scanned));
  const already = candidates.length - todo.length;
  if (todo.length) {
    onProgress('scan', already, candidates.length);
    const { client, ready } = getSharedStockfish();
    await ready;
    await sweepEndgames(todo, client, {
      onProgress: (done) => onProgress('scan', already + done, candidates.length),
      onScanned: (i, found) => {
        progress.scanned[candidateId(todo[i])] = found;
        progress.savedAt = Date.now();
        saveScanProgress(progress);
      },
    });
  }
  const games = candidates
    .map((c) => progress.scanned[candidateId(c)])
    .filter((r): r is NonNullable<typeof r> => !!r)
    .map(gameDrillFrom)
    .filter((d): d is PackDrill => !!d);
  return { candidates, games };
}

/**
 * Build and store a new focus. `account` is null when the player hasn't
 * linked a username — the focus then comes from site misses alone and has no
 * rematches beyond unresolved ones carried from the previous focus.
 */
export async function buildPack(
  account: PackAccount | null,
  previous: TrainingPack | null,
  onProgress: OnProgress = () => {},
): Promise<TrainingPack> {
  let candidates: EndgameSweepCandidate[] = [];
  let games: PackDrill[] = [];
  if (account) ({ candidates, games } = await scanGames(account, onProgress));

  onProgress('site');
  const site = await siteMissDrills();

  onProgress('focus');
  const carryOver = carryOverDrills(previous);
  // Where they actually go wrong: misplayed game positions, lost endgames
  // the scan couldn't pin to one move, and drills missed here.
  const diagnosis = diagnoseFocus({
    carryOver,
    games,
    site,
    candidates,
    fallback: previous?.weakness ?? 'rook',
  });
  const weakness = diagnosis.category;
  const drills = selectRematches(carryOver, games);

  onProgress('save');
  const res = await authedFetch('/api/pack', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...(account ?? {}), weakness, diagnosis, drills }),
  });
  if (res.status === 403) throw new PackBuildError('premium_required');
  if (!res.ok) throw new PackBuildError('save_failed');
  clearScanProgress();
  return (await res.json()).pack;
}
