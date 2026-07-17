// Transfer-puzzle sourcing for the Phase 2 training sequence (spec section
// 6, step 5) — deliberately NOT procedurally generated (unlike the contrast
// position in momentFacts/contrast.py): a synthetic transfer position is much
// harder to make natural, so this only ever returns something authentic.
//
// Sourcing order:
//   1. Another position from the player's OWN games sharing the same
//      thinking_error (the strongest "this is really your pattern" proof).
//   2. A verified position from the curated fallback bank
//      (diagnosis_transfer_bank — starts empty; seeded as content work).
//   3. None yet — the training sequence simply skips this step.

import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

export interface TransferPuzzle {
  source: 'own_history' | 'curated_bank';
  fen: string;
  bestMoveSan: string;
  teachingRule: string | null;
  momentId?: string;
}

export async function findTransferPuzzle(
  userId: string,
  excludeMomentId: string,
  thinkingError: string,
  boardEvent: string
): Promise<TransferPuzzle | null> {
  const { data: ownRows, error: ownErr } = await supabase
    .from('diagnosis_moments')
    .select('id, fen_before, best_move')
    .eq('user_id', userId)
    .eq('player', 'user')
    .eq('thinking_error', thinkingError)
    .neq('id', excludeMomentId)
    .not('best_move', 'is', null)
    .order('created_at', { ascending: false })
    .limit(5);
  if (ownErr) throw new Error(`transfer puzzle own-history read: ${ownErr.message}`);
  if (ownRows && ownRows.length > 0) {
    const pick = ownRows[Math.floor(Math.random() * ownRows.length)];
    return {
      source: 'own_history',
      fen: pick.fen_before,
      bestMoveSan: pick.best_move,
      teachingRule: null,
      momentId: pick.id
    };
  }

  const { data: bankRows, error: bankErr } = await supabase
    .from('diagnosis_transfer_bank')
    .select('fen, best_move_san, teaching_rule')
    .eq('board_event', boardEvent)
    .eq('thinking_error', thinkingError)
    .limit(10);
  if (bankErr) throw new Error(`transfer puzzle bank read: ${bankErr.message}`);
  if (bankRows && bankRows.length > 0) {
    const pick = bankRows[Math.floor(Math.random() * bankRows.length)];
    return {
      source: 'curated_bank',
      fen: pick.fen,
      bestMoveSan: pick.best_move_san,
      teachingRule: pick.teaching_rule ?? null
    };
  }

  return null;
}
