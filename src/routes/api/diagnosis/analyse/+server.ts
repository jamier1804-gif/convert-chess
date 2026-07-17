// POST /api/diagnosis/analyse — runs the lite-scan worker on one already-imported
// game. Caller is responsible for orchestration (which games to analyse, in
// what order).
//
// Body: { userId, gameId }
// Response: { gameId, moments, blunderCountUser, mistakeCountUser, inaccuracyCountUser,
//             accuracyUser, accuracyOpp, totalMoves, durationMs }
//
// Side effects:
//   - inserts rows into diagnosis_moments
//   - updates diagnosis_games (analysed_at, accuracy_*, *_count_user)

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { analyseDiagnosisGame } from '$lib/server/diagnosisGames';

// Service-role client — bypasses RLS, we scope by user_id in code.
const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const POST: RequestHandler = async ({ request }) => {
  let body: { userId?: string; gameId?: string };
  try {
    body = await request.json();
  } catch {
    throw error(400, 'Invalid JSON');
  }
  if (!body.userId) throw error(400, 'userId required');
  if (!body.gameId) throw error(400, 'gameId required');

  // Load the game row.
  const { data: game, error: fetchErr } = await supabase
    .from('diagnosis_games')
    .select('id, user_id, pgn, player_color, analysed_at, start_time_secs, increment_secs')
    .eq('id', body.gameId)
    .eq('user_id', body.userId)
    .single();

  if (fetchErr || !game) throw error(404, 'Game not found for this user');
  if (!game.pgn) throw error(400, 'Game has no PGN');
  if (game.player_color !== 'white' && game.player_color !== 'black') {
    throw error(400, `Unknown player_color: ${game.player_color}`);
  }

  let outcome;
  try {
    outcome = await analyseDiagnosisGame(supabase, game as any, body.userId);
  } catch (e: any) {
    console.error('[diagnosis/analyse] failed:', e?.message ?? e);
    throw error(500, `analyse failed: ${e?.message ?? 'unknown'}`);
  }

  return json({
    gameId: game.id,
    moments: outcome.moments,
    blunderCountUser: outcome.blunderCountUser,
    mistakeCountUser: outcome.mistakeCountUser,
    inaccuracyCountUser: outcome.inaccuracyCountUser,
    accuracyUser: outcome.accuracyUser,
    accuracyOpp: outcome.accuracyOpp,
    totalMoves: outcome.totalMoves,
    durationMs: outcome.durationMs,
  });
};
