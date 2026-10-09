// Browser side of the weekly pack: API calls, and building a new pack —
// pull the player's games, scan them with the local engine, gather their
// site misses, top up with their weakest endgame type, store it.

import { authedFetch } from '$lib/authedFetch';
import { classifyEndgame } from '$lib/endgame/categories';
import { GAME_BY_KEY, type GameKey } from '$lib/data/skills';
import { getSharedStockfish } from '$lib/engine/sharedStockfish';
import { sweepEndgames } from '$lib/import/blunderScan';
import type { EndgameSweepCandidate, Platform } from '$lib/import/types';
import type { PackSpeed } from '$lib/import';
import { loadDrillsByContent, sampleDrills } from '$lib/training/drills';
import { assembleDrills, carryOverDrills, gameDrillFrom, pickWeakness } from './build';
import { PACK_SIZE, type PackDrill, type PackResult, type SiteMiss, type TrainingPack } from './types';

export interface PackAccount {
  platform: Platform;
  username: string;
  speeds: PackSpeed[];
}

export type BuildStage = 'games' | 'scan' | 'site' | 'focus' | 'save';

export class PackBuildError extends Error {
  constructor(public code: 'user_not_found' | 'rate_limited' | 'fetch_failed' | 'save_failed' | 'empty') {
    super(code);
  }
}

export async function fetchCurrentPack(): Promise<TrainingPack | null> {
  const res = await authedFetch('/api/pack');
  if (!res.ok) throw new Error(`pack load failed (${res.status})`);
  return (await res.json()).pack ?? null;
}

export async function recordPackResult(packId: string, drillId: string, correct: boolean): Promise<Record<string, PackResult> | null> {
  try {
    const res = await authedFetch('/api/pack/result', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ packId, drillId, correct }),
    });
    return res.ok ? (await res.json()).results : null;
  } catch {
    return null;
  }
}

async function importGames(account: PackAccount): Promise<EndgameSweepCandidate[]> {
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
    },
  }));
}

/**
 * Build and store a new pack. `account` is null when the player hasn't
 * linked a username — the pack is then site misses + focus drills only.
 */
export async function buildPack(
  account: PackAccount | null,
  previous: TrainingPack | null,
  onProgress: (stage: BuildStage, done?: number, total?: number) => void = () => {},
): Promise<TrainingPack> {
  let candidates: EndgameSweepCandidate[] = [];
  let games: PackDrill[] = [];
  if (account) {
    onProgress('games');
    candidates = await importGames(account);
    if (candidates.length) {
      onProgress('scan', 0, candidates.length);
      const { client, ready } = getSharedStockfish();
      await ready;
      const { replayable } = await sweepEndgames(candidates, client, {
        onProgress: (done, total) => onProgress('scan', done, total),
      });
      games = replayable.map(gameDrillFrom).filter((d): d is PackDrill => !!d);
    }
  }

  onProgress('site');
  const site = await siteMissDrills();

  onProgress('focus');
  const carryOver = carryOverDrills(previous);
  // Where they actually go wrong: misplayed game positions, lost endgames
  // the scan couldn't pin to one move, and drills missed here.
  const weakness = pickWeakness(
    [...games, ...carryOver, ...site].map((d) => d.meta.category)
      .concat(candidates.map((c) => c.category)),
    previous?.weakness ?? 'rook',
  );
  const focus: PackDrill[] = (await sampleDrills(weakness, PACK_SIZE)).map((d) => ({
    ...d,
    meta: { source: 'focus', category: weakness },
  }));

  const drills = assembleDrills({ carryOver, games, site, focus });
  if (!drills.length) throw new PackBuildError('empty');

  onProgress('save');
  const res = await authedFetch('/api/pack', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...(account ?? {}), weakness, drills }),
  });
  if (!res.ok) throw new PackBuildError('save_failed');
  return (await res.json()).pack;
}
