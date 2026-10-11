// "Rematch ready": between full rescans, look at games played since the
// focus was built and turn any new slipped endgame into a rematch straight
// away. Runs quietly in the background on the homepage and /pack, at most
// every CHECK_GAP_MS, and only scans the handful of new games with the engine.

import { authedFetch } from '$lib/authedFetch';
import { getSharedStockfish } from '$lib/engine/sharedStockfish';
import { sweepEndgames } from '$lib/import/blunderScan';
import { gameDrillFrom, isRematch } from './build';
export { freshRematch } from './build';
import { importGames } from './client';
import { cachePack } from './cache';
import { REMATCH_SLOTS, type PackDrill, type TrainingPack } from './types';

const KEY = 'cc-rematch-check';
const CHECK_GAP_MS = 20 * 60 * 1000;

interface CheckState {
  packId: string;
  /** Newest game time already looked at. */
  seenUntil: string;
  checkedAt: number;
}

function readState(packId: string): CheckState | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as CheckState | null;
    return saved?.packId === packId ? saved : null;
  } catch {
    return null;
  }
}

function writeState(state: CheckState): void {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* checks again next visit */ }
}

let inFlight: Promise<TrainingPack | null> | null = null;

/**
 * Look for slips in games played since the last look. Resolves to the
 * updated focus when rematches were added, otherwise null. Never throws.
 */
export function checkNewGames(pack: TrainingPack, userId: string, now: Date = new Date()): Promise<TrainingPack | null> {
  inFlight ??= run(pack, userId, now).catch(() => null).finally(() => { inFlight = null; });
  return inFlight;
}

async function run(pack: TrainingPack, userId: string, now: Date): Promise<TrainingPack | null> {
  if (!pack.username || !pack.platform || !pack.speeds.length) return null;
  const state = readState(pack.id);
  if (state && now.getTime() - state.checkedAt < CHECK_GAP_MS) return null;
  const seenUntil = Date.parse(state?.seenUntil ?? pack.createdAt);

  const candidates = (await importGames({ platform: pack.platform, username: pack.username, speeds: pack.speeds }))
    .filter((c) => c.game.playedAt && Date.parse(c.game.playedAt) > seenUntil);
  const newest = candidates.reduce((t, c) => Math.max(t, Date.parse(c.game.playedAt!)), seenUntil);
  writeState({ packId: pack.id, seenUntil: new Date(newest).toISOString(), checkedAt: now.getTime() });
  if (!candidates.length) return null;

  const { client, ready } = getSharedStockfish();
  await ready;
  const { replayable } = await sweepEndgames(candidates, client);
  const have = new Set(pack.drills.map((d) => d.id));
  const drills = replayable
    .map(gameDrillFrom)
    .filter((d): d is PackDrill => !!d && isRematch(d) && !have.has(d.id))
    .slice(0, REMATCH_SLOTS);
  if (!drills.length) return null;

  const res = await authedFetch('/api/pack/rematches', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ packId: pack.id, drills }),
  });
  if (!res.ok) return null;
  const updated: TrainingPack | null = (await res.json()).pack ?? null;
  if (updated) cachePack(userId, updated);
  return updated;
}
