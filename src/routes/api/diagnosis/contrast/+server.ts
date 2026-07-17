// POST /api/diagnosis/contrast — the "contrast position" training step
// (spec section 6, step 4): a minimal, Stockfish-verified variant of the
// player's own moment where the SAME move they played is now safe. See
// chess-coach/app/analysis/contrast.py for the generation + validation.
//
// Cached per-moment in diagnosis_contrast_positions: a row with
// contrast_fen = NULL is a real, cached "no recipe validated" answer, not a
// cache miss — repeat calls never re-hit chess-coach for a moment that's
// already been checked.
//
// Auth: Supabase Bearer token; the moment must belong to the caller.
// Body:     { momentId }
// Response: { contrast: {...} | null }

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { Chess } from 'chess.js';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireUser } from '$lib/server/auth';
import { coachContrastPosition, CoachBackendError } from '$lib/server/coachBackend';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

const CONTRAST_COLS =
  'contrast_fen, candidate_move_uci, candidate_move_san, refutation_san, changed_fact, original_answer, contrast_answer, teaching_rule, pieces_changed';

function rowToContrast(row: Record<string, any>) {
  if (!row.contrast_fen) return null;
  return {
    contrast_fen: row.contrast_fen,
    candidate_move_uci: row.candidate_move_uci,
    candidate_move_san: row.candidate_move_san,
    refutation_san: row.refutation_san ?? [],
    changed_fact: row.changed_fact,
    original_answer: row.original_answer,
    contrast_answer: row.contrast_answer,
    teaching_rule: row.teaching_rule,
    pieces_changed: row.pieces_changed
  };
}

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const body = await request.json().catch(() => ({}));
  const momentId: string | undefined = body?.momentId;
  if (!momentId) throw error(400, 'momentId required');

  const { data: cached, error: cacheReadErr } = await supabase
    .from('diagnosis_contrast_positions')
    .select(CONTRAST_COLS)
    .eq('moment_id', momentId)
    .eq('user_id', user.id)
    .maybeSingle();
  if (cacheReadErr) throw error(500, `contrast cache read: ${cacheReadErr.message}`);
  if (cached) return json({ contrast: rowToContrast(cached) });

  const { data: moment, error: readErr } = await supabase
    .from('diagnosis_moments')
    .select('id, user_id, fen_before, played_move')
    .eq('id', momentId)
    .maybeSingle();
  if (readErr) throw error(500, `moment read: ${readErr.message}`);
  if (!moment) throw error(404, 'moment not found');
  if (moment.user_id !== user.id) throw error(403, 'not your moment');

  let playedUci: string;
  try {
    const board = new Chess(moment.fen_before);
    const move = board.move(moment.played_move);
    if (!move) throw new Error('illegal');
    playedUci = move.from + move.to + (move.promotion ?? '');
  } catch {
    throw error(400, `${moment.played_move} is not legal at this moment's fen_before.`);
  }

  let result: Awaited<ReturnType<typeof coachContrastPosition>>;
  try {
    result = await coachContrastPosition({
      fen_before: moment.fen_before,
      played_uci: playedUci,
      depth: 14,
      multipv: 3
    });
  } catch (e) {
    if (e instanceof CoachBackendError) {
      const offline = e.status === 503;
      throw error(offline ? 503 : 502, offline ? 'coach service is not running' : 'coach could not generate a contrast');
    }
    throw error(500, 'unexpected coach error');
  }

  const c = result.contrast;
  const { error: writeErr } = await supabase.from('diagnosis_contrast_positions').upsert(
    {
      moment_id: momentId,
      user_id: user.id,
      contrast_fen: c?.contrast_fen ?? null,
      candidate_move_uci: c?.candidate_move_uci ?? null,
      candidate_move_san: c?.candidate_move_san ?? null,
      refutation_san: c?.refutation_san ?? [],
      changed_fact: c?.changed_fact ?? null,
      original_answer: c?.original_answer ?? null,
      contrast_answer: c?.contrast_answer ?? null,
      teaching_rule: c?.teaching_rule ?? null,
      pieces_changed: c?.pieces_changed ?? null
    },
    { onConflict: 'moment_id' }
  );
  if (writeErr) console.warn('[diagnosis/contrast] cache write failed:', writeErr.message);

  return json({ contrast: c ?? null });
};
