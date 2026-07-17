// POST /api/diagnosis/moment-facts — compute (or return cached) Layer A/B
// diagnosis taxonomy for one moment: board event, thinking error, confidence,
// severity. Backs the pattern-aggregation dashboard and the drill "why"
// panel's structured facts (distinct from /api/diagnosis/explain's narrated
// prose — this never calls the LLM).
//
// Idempotent: once facts_computed_at is set on the moment, repeat calls
// return the cached row without re-invoking the coach backend.
//
// Auth: Supabase Bearer token; the moment must belong to the caller.
// Body:     { momentId }
// Response: { board_event, board_event_summary, thinking_error,
//              thinking_error_summary, diagnosis_confidence, severity,
//              severity_components, evidence, verified_refutation }

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { Chess } from 'chess.js';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireUser } from '$lib/server/auth';
import { coachDiagnoseMove } from '$lib/server/coachBackend';
import { CoachBackendError } from '$lib/server/coachBackend';
import { extractMomentFacts, persistMomentFacts, type MomentFacts } from '$lib/server/momentFacts';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

const FACTS_COLS =
  'board_event, board_event_summary, thinking_error, thinking_error_summary, ' +
  'diagnosis_confidence, severity, severity_components, evidence, verified_refutation';

function cachedResponse(row: Record<string, any>): MomentFacts {
  return {
    board_event: row.board_event,
    board_event_summary: row.board_event_summary,
    thinking_error: row.thinking_error,
    thinking_error_summary: row.thinking_error_summary,
    diagnosis_confidence: row.diagnosis_confidence,
    severity: row.severity,
    severity_components: row.severity_components,
    evidence: row.evidence ?? [],
    verified_refutation: row.verified_refutation ?? []
  };
}

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const body = await request.json().catch(() => ({}));
  const momentId: string | undefined = body?.momentId;
  if (!momentId) throw error(400, 'momentId required');

  const { data: moment, error: readErr } = await supabase
    .from('diagnosis_moments')
    .select(`id, user_id, fen_before, played_move, win_change_pct, facts_computed_at, ${FACTS_COLS}`)
    .eq('id', momentId)
    .maybeSingle();
  if (readErr) throw error(500, `moment read: ${readErr.message}`);
  if (!moment) throw error(404, 'moment not found');
  if (moment.user_id !== user.id) throw error(403, 'not your moment');

  if (moment.facts_computed_at) {
    return json(cachedResponse(moment));
  }

  let playedUci: string;
  try {
    const board = new Chess(moment.fen_before);
    const move = board.move(moment.played_move);
    if (!move) throw new Error('illegal');
    playedUci = move.from + move.to + (move.promotion ?? '');
  } catch {
    throw error(400, `${moment.played_move} is not legal at this moment's fen_before.`);
  }

  let analysisReport: Record<string, unknown>;
  try {
    const result = await coachDiagnoseMove({
      fen_before: moment.fen_before,
      played_uci: playedUci,
      depth: 15,
      multipv: 3,
      mover: 'user'
    });
    analysisReport = result.analysis_report;
  } catch (e) {
    if (e instanceof CoachBackendError) {
      const offline = e.status === 503;
      throw error(offline ? 503 : 502, offline ? 'coach service is not running' : 'coach could not analyse this moment');
    }
    throw error(500, 'unexpected coach error');
  }

  const facts = extractMomentFacts(analysisReport, moment.win_change_pct ?? 0);
  await persistMomentFacts(momentId, facts);
  return json(facts);
};
