// POST /api/diagnosis/time-controls/snapshot
//
// Records one snapshot row per time-control bucket the user currently has
// games in. Called right after a fresh analysis run completes so the user's
// progress timeline gets a new datapoint.
//
// Body: { userId }
// Response: { inserted: number }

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
} from '$lib/server/timeControlAggregation';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});


// Don't write a snapshot if there's already one from the last hour — protects
// against double-clicks / re-runs in quick succession spamming the timeline.
const DEDUP_WINDOW_MS = 60 * 60 * 1000;

export const POST: RequestHandler = async ({ request }) => {
  const body = await request.json().catch(() => ({} as any));
  const userId: string | undefined = body.userId;
  if (!userId) throw error(400, 'userId required');

  // Pull all games + moments — same data the read endpoint uses.
  const { data: games, error: gErr } = await supabase
    .from('diagnosis_games')
    .select('id, start_time_secs, increment_secs, opening_name, result, player_color, accuracy_user, blunder_count_user, mistake_count_user, inaccuracy_count_user, total_moves, played_at')
    .eq('user_id', userId)
    .not('analysed_at', 'is', null);
  if (gErr) throw error(500, gErr.message);
  if (!games || games.length === 0) return json({ inserted: 0 });

  const { data: moments, error: mErr } = await supabase
    .from('diagnosis_moments')
    .select('game_id, player, moment_type, game_phase, position_state, tags, time_spent_secs')
    .in('game_id', games.map(g => g.id));
  if (mErr) throw error(500, mErr.message);

  // Group by bucket.
  const byBucket: Record<TcBucket, { games: any[]; moments: any[] }> = {
    bullet: { games: [], moments: [] },
    blitz: { games: [], moments: [] },
    rapid: { games: [], moments: [] },
    classical: { games: [], moments: [] },
  };
  const gameBucket = new Map<string, TcBucket>();
  for (const g of games) {
    const b = bucketForGame(g.start_time_secs, g.increment_secs);
    byBucket[b].games.push(g);
    gameBucket.set(g.id, b);
  }
  for (const m of (moments ?? [])) {
    const b = gameBucket.get(m.game_id);
    if (b) byBucket[b].moments.push(m);
  }

  // Dedup: pull each bucket's most recent snapshot.
  const { data: recent } = await supabase
    .from('diagnosis_tc_snapshots')
    .select('tc_bucket, snapshot_at')
    .eq('user_id', userId)
    .order('snapshot_at', { ascending: false })
    .limit(TC_BUCKETS.length * 4);
  const lastByBucket = new Map<string, number>();
  for (const r of (recent ?? [])) {
    if (!lastByBucket.has(r.tc_bucket)) lastByBucket.set(r.tc_bucket, Date.parse(r.snapshot_at));
  }

  const now = Date.now();
  const rows: any[] = [];
  for (const b of TC_BUCKETS) {
    if (byBucket[b].games.length === 0) continue;
    const lastAt = lastByBucket.get(b);
    if (lastAt && (now - lastAt) < DEDUP_WINDOW_MS) continue;

    const agg = aggregateBucket(b, byBucket[b].games, byBucket[b].moments);
    rows.push({
      user_id: userId,
      tc_bucket: b,
      games_count: agg.games_count,
      blunders_per_game: agg.blunders_per_game,
      mistakes_per_game: agg.mistakes_per_game,
      inaccuracies_per_game: agg.inaccuracies_per_game,
      accuracy_avg: agg.accuracy_avg,
      win_rate: agg.win_rate,
      draw_rate: agg.draw_rate,
      loss_rate: agg.loss_rate,
      top_opening: agg.top_opening?.name ?? null,
      top_weakness_tag: agg.top_weakness_tag,
      playstyle_label: agg.playstyle.label,
      data: agg,
    });
  }

  if (rows.length === 0) return json({ inserted: 0 });

  const { error: iErr } = await supabase.from('diagnosis_tc_snapshots').insert(rows);
  if (iErr) throw error(500, iErr.message);

  return json({ inserted: rows.length });
};
