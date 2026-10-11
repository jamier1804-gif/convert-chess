// Adaptive-focus storage, shared by the legacy-named /api/pack endpoints.

import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { asEndgameCategory } from '$lib/endgame/categories';
import { asPackSpeeds } from '$lib/import';
import type { PackDrill, PointsLedger, TrainingPack } from '$lib/pack/types';
import { pointsAtStake } from '$lib/pack/build';
import { validatePackDiagnosis } from '$lib/pack/validate';

export const packsDb = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const PACK_COLUMNS = 'id, created_at, expires_at, platform, username, speeds, weakness, diagnosis, drills, results';

export function toPack(row: any): TrainingPack {
  return {
    id: row.id,
    createdAt: new Date(row.created_at).toISOString(),
    expiresAt: new Date(row.expires_at).toISOString(),
    platform: row.platform === 'lichess' || row.platform === 'chesscom' ? row.platform : null,
    username: row.username ?? null,
    speeds: asPackSpeeds(row.speeds),
    weakness: asEndgameCategory(row.weakness) ?? 'rook',
    diagnosis: validatePackDiagnosis(row.diagnosis),
    drills: Array.isArray(row.drills) ? row.drills : [],
    results: row.results && typeof row.results === 'object' ? row.results : {},
  };
}

/** The user's newest pack, or null. */
export async function latestPack(userId: string): Promise<TrainingPack | null> {
  const { data, error } = await packsDb
    .from('training_packs')
    .select(PACK_COLUMNS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`pack read: ${error.message}`);
  return data ? toPack(data) : null;
}

/** When the user built their first pack — the start of a free account's free week. */
export async function firstPackCreatedAt(userId: string): Promise<Date | null> {
  const { data, error } = await packsDb
    .from('training_packs')
    .select('created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`pack read: ${error.message}`);
  return data ? new Date(data.created_at) : null;
}

/** How many past scans the lifetime points ledger reads. */
const LEDGER_PACKS = 30;

/**
 * Endgame points lost in the player's games and won back in rematches, across
 * their recent scans. A position carried from one scan to the next is counted
 * once, and counts as won back if any scan recorded the win.
 */
export async function pointsLedger(userId: string): Promise<PointsLedger> {
  const { data, error } = await packsDb
    .from('training_packs')
    .select('drills, results')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(LEDGER_PACKS);
  if (error) throw new Error(`pack read: ${error.message}`);
  const points = new Map<string, number>();
  const won = new Set<string>();
  for (const row of data ?? []) {
    const results = row.results && typeof row.results === 'object' ? row.results : {};
    for (const drill of (Array.isArray(row.drills) ? row.drills : []) as PackDrill[]) {
      if (!drill?.meta) continue;
      const value = pointsAtStake(drill);
      if (!value) continue;
      points.set(drill.id, value);
      if (results[drill.id]?.correct) won.add(drill.id);
    }
  }
  let lost = 0;
  let reclaimed = 0;
  for (const [id, value] of points) {
    lost += value;
    if (won.has(id)) reclaimed += value;
  }
  return { lost, reclaimed };
}
