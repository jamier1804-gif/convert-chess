// Storage for positions from the player's games, shared by /api/my-games.
// Kept in the training_packs table from the old focus page: one row per
// scan, the newest is current.

import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { asPackSpeeds } from '$lib/import';
import { isGamePosition } from '$lib/myGames/validate';
import { selectFreeDailyTraining } from '$lib/myGames/build';
import { FREE_MY_GAMES_TRAINING_PER_DAY } from '$lib/limits';
import { periodResetAt } from '$lib/server/quotas';
import type { MyGames } from '$lib/myGames/types';

export const myGamesDb = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const MY_GAMES_TABLE = 'training_packs';
export const MY_GAMES_COLUMNS = 'id, created_at, platform, username, speeds, report, drills, results';

export function toMyGames(row: any): MyGames {
  const platform = row.platform === 'lichess' || row.platform === 'chesscom' ? row.platform : null;
  const report = (Array.isArray(row.report) ? row.report : Array.isArray(row.drills) ? row.drills : []).filter(isGamePosition);
  return {
    id: row.id,
    scannedAt: new Date(row.created_at).toISOString(),
    account: platform && row.username ? { platform, username: row.username, speeds: asPackSpeeds(row.speeds) } : null,
    reportPositions: report,
    positions: report,
    results: row.results && typeof row.results === 'object' ? row.results : {},
    trainingAllowance: { used: 0, limit: null, remaining: null, resetAt: null },
  };
}

/** Shape the complete stored report into the positions a tier may train now. */
export function withTrainingAccess(games: MyGames, premium: boolean, used = 0, now = new Date()): MyGames {
  if (premium) return {
    ...games,
    positions: games.reportPositions,
    trainingAllowance: { used: 0, limit: null, remaining: null, resetAt: null },
  };
  const safeUsed = Math.max(0, used);
  return {
    ...games,
    positions: selectFreeDailyTraining(games.reportPositions, safeUsed, now, FREE_MY_GAMES_TRAINING_PER_DAY, games.results),
    trainingAllowance: {
      used: safeUsed,
      limit: FREE_MY_GAMES_TRAINING_PER_DAY,
      remaining: Math.max(0, FREE_MY_GAMES_TRAINING_PER_DAY - safeUsed),
      resetAt: periodResetAt('daily'),
    },
  };
}

/** The user's newest scan, or null. */
export async function latestMyGames(userId: string): Promise<MyGames | null> {
  const { data, error } = await myGamesDb
    .from(MY_GAMES_TABLE)
    .select(MY_GAMES_COLUMNS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`my games read: ${error.message}`);
  return data ? toMyGames(data) : null;
}
