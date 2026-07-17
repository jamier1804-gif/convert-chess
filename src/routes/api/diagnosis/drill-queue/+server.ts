// GET /api/diagnosis/drill-queue?userId=X&localDate=YYYY-MM-DD
//
// Returns today's drill queue for the user — the moments they should drill
// right now. Used by the drill page when no manual filter is in the URL.
//
// Behaviour:
//   1. Read pending queue rows (queued_for_date <= today, completed_at NULL).
//   2. If we have fewer than the daily target, top up with "new" moments
//      (moments that have never been queued before, ordered by severity)
//      and INSERT fresh queue rows for them at queued_for_date = today.
//   3. Return the merged moment list in the order the drill page should
//      serve them (pending first, then newly queued).
//
// We INSERT queue rows for new moments at fetch time (rather than on the
// first answer) so the queue is authoritative — a returning user sees the
// same list, and we can show "N due today" badges accurately.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { SR_DAILY_TARGET } from '$lib/server/srSchedule';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const MOMENT_COLS =
  'id, game_id, move_number, played_move, best_move, moment_type, position_state, game_phase, win_change_pct, fen_before, tags';

export const GET: RequestHandler = async ({ url }) => {
  const userId = url.searchParams.get('userId');
  const localDate = url.searchParams.get('localDate');
  if (!userId)    throw error(400, 'userId required');
  if (!localDate || !/^\d{4}-\d{2}-\d{2}$/.test(localDate)) {
    throw error(400, 'localDate (YYYY-MM-DD) required');
  }

  // ── 1. pending: due today, not completed ──────────────────────────────────
  const { data: pending, error: pErr } = await supabase
    .from('diagnosis_drill_queue')
    .select('id, moment_id, queued_for_date, position')
    .eq('user_id', userId)
    .is('completed_at', null)
    .lte('queued_for_date', localDate)
    .order('queued_for_date', { ascending: true })
    .order('position', { ascending: true });
  if (pErr) throw error(500, `queue read: ${pErr.message}`);

  const pendingMomentIds = (pending ?? []).map(r => r.moment_id);

  // ── 2. top up with new moments if we have headroom ────────────────────────
  let toCreateMomentIds: string[] = [];
  if (pendingMomentIds.length < SR_DAILY_TARGET) {
    const headroom = SR_DAILY_TARGET - pendingMomentIds.length;

    // Find moments this user has never had queued before. We over-fetch a bit
    // (top 50 worst) and filter by "no existing queue row" in JS to avoid a
    // gnarly NOT-IN subquery against a potentially large queue table.
    const { data: worst, error: mErr } = await supabase
      .from('diagnosis_moments')
      .select('id, win_change_pct')
      .eq('user_id', userId)
      .eq('player', 'user')
      .in('moment_type', ['blunder', 'mistake'])
      .not('best_move', 'is', null)
      .order('win_change_pct', { ascending: false })
      .limit(50);
    if (mErr) throw error(500, `moments read: ${mErr.message}`);

    const candidateIds = (worst ?? []).map(m => m.id);
    if (candidateIds.length > 0) {
      const { data: queued, error: qErr } = await supabase
        .from('diagnosis_drill_queue')
        .select('moment_id')
        .eq('user_id', userId)
        .in('moment_id', candidateIds);
      if (qErr) throw error(500, `queue dedup: ${qErr.message}`);
      const alreadyQueued = new Set((queued ?? []).map(r => r.moment_id));
      toCreateMomentIds = candidateIds
        .filter(id => !alreadyQueued.has(id))
        .slice(0, headroom);
    }

    // Insert new queue rows for them at today's date, positioned after pending.
    if (toCreateMomentIds.length > 0) {
      const startPos = (pending ?? []).length;
      const rows = toCreateMomentIds.map((moment_id, i) => ({
        user_id: userId,
        moment_id,
        queued_for_date: localDate,
        position: startPos + i + 1,
      }));
      const { error: insErr } = await supabase
        .from('diagnosis_drill_queue')
        .insert(rows);
      if (insErr) throw error(500, `queue seed: ${insErr.message}`);
    }
  }

  // ── 3. fetch full moment rows for the merged list ─────────────────────────
  const orderedIds = [...pendingMomentIds, ...toCreateMomentIds];
  if (orderedIds.length === 0) {
    return json({ moments: [], dueCount: 0, newCount: 0 });
  }

  const { data: moments, error: fErr } = await supabase
    .from('diagnosis_moments')
    .select(MOMENT_COLS)
    .in('id', orderedIds);
  if (fErr) throw error(500, `moment fetch: ${fErr.message}`);

  // Attach the source game to each moment so the drill page can say which
  // game the blunder came from (opponent, rating, result, date).
  const gameIds = [...new Set((moments ?? []).map(m => m.game_id))];
  const { data: games } = await supabase
    .from('diagnosis_games')
    .select('id, white_username, black_username, white_rating, black_rating, result, played_at, opening_name, player_color, platform')
    .in('id', gameIds);
  const gameById = new Map((games ?? []).map(g => [g.id, g]));

  // Preserve the ordering from orderedIds (Supabase IN doesn't guarantee it).
  const byId = new Map((moments ?? []).map(m => [m.id, { ...m, game: gameById.get(m.game_id) ?? null }]));
  const ordered = orderedIds.map(id => byId.get(id)).filter(Boolean);

  return json({
    moments: ordered,
    dueCount: pendingMomentIds.length,
    newCount: toCreateMomentIds.length,
  });
};
