// Production wiring for verifyRun: the same static pools the games fetch,
// Safe or Blunder drills from Supabase, the player's stored game positions,
// and the Lichess tablebase.

import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import convertPool from '../../../../static/convert-it-pool.json';
import convertLevels from '../../../../static/convert-it-levels.json';
import holdPool from '../../../../static/pools/hold-the-draw-pool.json';
import holdLevels from '../../../../static/pools/hold-the-draw-levels.json';
import countdownPool from '../../../../static/endgame-rush-pool.json';
import type { ConvertPoolEntry } from '$lib/endgame/convertIt';
import type { HoldPoolEntry } from '$lib/endgame/holdTheDraw';
import { lichessTablebase } from './tablebase';
import type { CountdownDrill, SobDrillRow, VerifyContext } from './verifyRun';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function sobDrills(ids: number[]): Promise<SobDrillRow[]> {
  const { data, error } = await supabase
    .from('safe_or_blunder_drills')
    .select('id, fen, proposed_move_uci, is_safe, difficulty, refutation_move_uci, continuation_moves_uci')
    .in('id', ids);
  if (error) throw new Error(`sob drills read: ${error.message}`);
  return (data ?? []) as SobDrillRow[];
}

export function verifyContext(issuedAt: number): VerifyContext {
  return {
    issuedAt,
    now: Date.now(),
    tablebase: lichessTablebase,
    // The same two files the game loads: mined archetypes plus level positions.
    convertPool: [...convertPool, ...convertLevels] as ConvertPoolEntry[],
    holdPool: [...holdPool, ...holdLevels] as unknown as HoldPoolEntry[],
    countdownPool: countdownPool as CountdownDrill[],
    sobDrills,
  };
}
