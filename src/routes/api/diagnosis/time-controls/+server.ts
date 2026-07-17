// GET /api/diagnosis/time-controls?userId=...
//
// Buckets the user's analysed games by time control (bullet / blitz / rapid /
// classical, using Lichess's own formula) and returns one aggregation per
// bucket — playstyle, top opening, strengths, weaknesses, headline metrics —
// plus the time-series of past snapshots for "watch your numbers move" charts.
//
// Stateless; no writes here. Use POST /api/diagnosis/time-controls/snapshot
// to record a new history point.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import {
  aggregateBucket,
  bucketForGame,
  TC_BUCKETS,
  type TcBucket,
  type TcGameRow,
  type TcMomentRow,
} from '$lib/server/timeControlAggregation';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const GET: RequestHandler = async ({ url }) => {
  const userId = url.searchParams.get('userId');
  if (!userId) throw error(400, 'userId required');

  const { data: games, error: gErr } = await supabase
    .from('diagnosis_games')
    .select('id, start_time_secs, increment_secs, opening_name, result, player_color, accuracy_user, blunder_count_user, mistake_count_user, inaccuracy_count_user, total_moves, played_at')
    .eq('user_id', userId)
    .not('analysed_at', 'is', null);
  if (gErr) throw error(500, gErr.message);
  const gameRows = (games ?? []) as TcGameRow[];

  if (gameRows.length === 0) return json({ buckets: [], history: {} });

  const ids = gameRows.map(g => g.id);
  const { data: moments, error: mErr } = await supabase
    .from('diagnosis_moments')
    .select('game_id, player, moment_type, game_phase, position_state, tags, time_spent_secs')
    .in('game_id', ids);
  if (mErr) throw error(500, mErr.message);
  const momentRows = (moments ?? []) as TcMomentRow[];

  const byBucket: Record<TcBucket, { games: TcGameRow[]; moments: TcMomentRow[] }> = {
    bullet: { games: [], moments: [] },
    blitz: { games: [], moments: [] },
    rapid: { games: [], moments: [] },
    classical: { games: [], moments: [] },
  };
  const gameBucket = new Map<string, TcBucket>();
  for (const g of gameRows) {
    const b = bucketForGame(g.start_time_secs, g.increment_secs);
    byBucket[b].games.push(g);
    gameBucket.set(g.id, b);
  }
  for (const m of momentRows) {
    const b = gameBucket.get(m.game_id);
    if (b) byBucket[b].moments.push(m);
  }

  const buckets = TC_BUCKETS
    .filter(b => byBucket[b].games.length > 0)
    .map(b => aggregateBucket(b, byBucket[b].games, byBucket[b].moments));

  // History is non-fatal: if the snapshots table is missing we still return
  // current state. Supabase signals missing tables via the `error` field
  // rather than throwing, so check that and fall back to empty history.
  const history: Record<string, any[]> = {};
  const { data: snaps, error: sErr } = await supabase
    .from('diagnosis_tc_snapshots')
    .select('tc_bucket, snapshot_at, games_count, blunders_per_game, mistakes_per_game, accuracy_avg, win_rate, top_opening, top_weakness_tag, playstyle_label')
    .eq('user_id', userId)
    .order('snapshot_at', { ascending: true });
  if (sErr) {
    console.warn('[time-controls] snapshots query failed:', sErr.message);
  } else {
    for (const row of (snaps ?? [])) {
      (history[row.tc_bucket] ||= []).push(row);
    }
  }

  return json({ buckets, history });
};
