// POST /api/diagnosis/train-game — push one reviewed game into the training loop.
//
// The bridge between the game-review page (my-blunders) and the diagnosis
// drill queue: takes the PGN the user just reviewed, upserts it into
// diagnosis_games, lite-scans it into diagnosis_moments, and from there the
// drill queue's daily top-up picks the worst moments automatically.
//
// Auth: Supabase Bearer token required (drills are per-account). No quota:
// one lite-scan costs about as much server engine time as the review the
// user just ran, and the button is once-per-game by construction (dedup on
// platform_game_id). Revisit if abused.
//
// Body:     { pgn, username, platform: 'lichess'|'chesscom', playerColor? }
//           (username resolves which side the user played; playerColor is a
//           fallback for PGNs whose headers don't carry the username.)
// Response: { gameId, alreadyTrained, moments, blunders, mistakes }

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { getUserFromRequest } from '$lib/server/auth';
import { analyseDiagnosisGame, parseGame } from '$lib/server/diagnosisGames';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const POST: RequestHandler = async ({ request }) => {
  let body: { pgn?: string; username?: string; platform?: string; playerColor?: string };
  try {
    body = await request.json();
  } catch {
    throw error(400, 'Invalid JSON');
  }
  const pgn = (body.pgn ?? '').trim();
  if (!pgn) throw error(400, 'pgn required');
  if (pgn.length > 50_000) throw error(400, 'PGN too large');
  const platform = body.platform === 'chesscom' ? 'chesscom' : 'lichess';

  const user = await getUserFromRequest(request);
  if (!user) throw error(401, 'Sign in to add games to your training queue.');

  const parsed = parseGame(pgn, body.username ?? '');
  if (!parsed) throw error(400, 'Could not identify this game (missing Site/Link header).');

  const playerColor =
    parsed.player_color ??
    (body.playerColor === 'white' || body.playerColor === 'black' ? body.playerColor : null);
  if (!playerColor) {
    throw error(400, 'Could not tell which side you played — pass playerColor.');
  }

  // Existing row? (Same dedup key as bulk import.)
  const { data: existing } = await supabase
    .from('diagnosis_games')
    .select('id, analysed_at, blunder_count_user, mistake_count_user, pgn, player_color, start_time_secs, increment_secs')
    .eq('user_id', user.id)
    .eq('platform', platform)
    .eq('platform_game_id', parsed.platform_game_id)
    .maybeSingle();

  if (existing?.analysed_at) {
    return json({
      gameId: existing.id,
      alreadyTrained: true,
      moments: null,
      blunders: existing.blunder_count_user ?? 0,
      mistakes: existing.mistake_count_user ?? 0,
    });
  }

  let gameRow = existing;
  if (!gameRow) {
    const { data: inserted, error: insErr } = await supabase
      .from('diagnosis_games')
      .insert({
        user_id: user.id,
        platform,
        platform_game_id: parsed.platform_game_id,
        pgn: parsed.pgn,
        white_username: parsed.white_username,
        black_username: parsed.black_username,
        white_rating: parsed.white_rating,
        black_rating: parsed.black_rating,
        result: parsed.result,
        time_control: parsed.time_control,
        start_time_secs: parsed.start_time_secs,
        increment_secs: parsed.increment_secs,
        opening_name: parsed.opening_name,
        player_color: playerColor,
        total_moves: parsed.total_moves,
        played_at: parsed.played_at,
      })
      .select('id, pgn, player_color, start_time_secs, increment_secs, analysed_at, blunder_count_user, mistake_count_user')
      .single();
    if (insErr || !inserted) throw error(500, `game insert failed: ${insErr?.message ?? 'unknown'}`);
    gameRow = inserted;
  }

  try {
    const outcome = await analyseDiagnosisGame(
      supabase,
      {
        id: gameRow.id,
        pgn: gameRow.pgn ?? parsed.pgn,
        player_color: (gameRow.player_color as 'white' | 'black') ?? playerColor,
        start_time_secs: gameRow.start_time_secs ?? parsed.start_time_secs,
        increment_secs: gameRow.increment_secs ?? parsed.increment_secs,
      },
      user.id,
    );
    return json({
      gameId: gameRow.id,
      alreadyTrained: false,
      moments: outcome.moments,
      blunders: outcome.blunderCountUser,
      mistakes: outcome.mistakeCountUser,
    });
  } catch (e: any) {
    console.error('[diagnosis/train-game] analyse failed:', e?.message ?? e);
    throw error(500, `analyse failed: ${e?.message ?? 'unknown'}`);
  }
};
