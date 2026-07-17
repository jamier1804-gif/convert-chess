// POST /api/diagnosis/narrative — the diagnosis dashboard's headline read.
//
// Deterministic: every sentence is composed from the same aggregation the
// time-controls tab renders (aggregateBucket over diagnosis_games/_moments),
// so the narrative can never disagree with the numbers next to it. No LLM
// call — per-blunder coaching prose lives in /api/diagnosis/explain; this
// endpoint is arithmetic + templates. (If a polish pass is ever wanted, wrap
// the composed summary the way chess-coach's narrator does — template first,
// validated rewrite second.)
//
// Auth: Supabase Bearer token. Quota: 'narrative', billed only on a cache
// miss. Cache: diagnosis_summaries keyed by (user_id, signature) where the
// signature hashes the bucket + analysed moment ids — any new analysed game
// changes the signature and triggers a fresh narrative. force=true bypasses.
//
// Body:     { bucket: 'bullet'|'blitz'|'rapid'|'classical', force?: boolean }
// Response: Narrative (see diagnosis/+page.svelte) — headline, summary,
//           evidence [{label,text}], sample_warning, next_action, progress,
//           progress_delta, hero_stat, stats, cached, generated_at.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { getUserFromRequest } from '$lib/server/auth';
import { enforceQuota } from '$lib/server/quotas';
import {
  aggregateBucket,
  bucketForGame,
  TC_BUCKETS,
  type TcBucket,
  type TcGameRow,
} from '$lib/server/timeControlAggregation';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const MIN_GAMES_SOLID = 5;

// Human labels/advice per blunderTagger tag. Anything unmapped gets the
// generic drill call-to-action.
const TAG_HEADLINES: Record<string, string> = {
  'hanging-piece':   'Hanging pieces are your biggest leak',
  'bad-trade':       'Losing trades are your biggest leak',
  'missed-mate':     'You are missing forced mates',
  'dropped-winning': 'Winning positions keep slipping away',
  'time-trouble':    'The clock is beating you before your opponent does',
  'rushed':          'Fast moves are costing you games',
  'equal-error':     'Level positions are where your games tip',
  'forcing-available': 'You are overlooking forcing moves',
  'from-loss':       'Bad positions are snowballing',
};

const TAG_ACTIONS: Record<string, string> = {
  'hanging-piece':   'Before you commit a move, ask one question: what does this leave undefended? Your drill queue is loaded with the exact positions where you skipped that check.',
  'bad-trade':       'Count the full exchange before you capture — what do you win, what comes back at you? Drill these trades until the counting is automatic.',
  'missed-mate':     'When the king looks exposed, hunt checks first. Replay these positions until the mating patterns jump out.',
  'dropped-winning': 'When you are winning, slow down and trade pieces, not favours. Drill your dropped wins until converting feels routine.',
  'time-trouble':    'Budget your clock: your blunders cluster when time runs short. Practise these positions at a calm pace so the patterns come faster in games.',
  'rushed':          'Your fast moves are your worst moves. Drill these positions and force yourself to find one alternative before committing.',
  'equal-error':     'Level positions decide your results. Drill these moments and look for your opponent’s best reply before you move.',
  'forcing-available': 'Checks, captures, threats — scan them in that order every move. Your queue has the moments where a forcing move was waiting.',
  'from-loss':       'When you are worse, dig in — one solid move at a time. Drill these positions to practise damage control.',
};

function sha(input: string): string {
  return createHash('sha256').update(input).digest('hex').slice(0, 32);
}

type EvidenceItem = { label: string; text: string };

// Cached rows store evidence as TEXT[]. New rows hold JSON-encoded
// {label,text}; legacy rows hold plain strings — wrap those on the way out.
function decodeEvidence(items: string[] | null | undefined): EvidenceItem[] {
  return (items ?? []).map((raw) => {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.text === 'string') {
        return { label: String(parsed.label ?? ''), text: parsed.text };
      }
    } catch {
      /* legacy plain string */
    }
    return { label: '', text: raw };
  });
}

export const POST: RequestHandler = async ({ request }) => {
  let body: { bucket?: string; force?: boolean };
  try {
    body = await request.json();
  } catch {
    throw error(400, 'Invalid JSON');
  }
  const bucket = (body.bucket ?? 'rapid') as TcBucket;
  if (!TC_BUCKETS.includes(bucket)) throw error(400, `Unknown bucket: ${body.bucket}`);

  const user = await getUserFromRequest(request);
  if (!user) throw error(401, 'Sign in to generate a diagnosis.');
  const userId = user.id;

  // ── Load the bucket's analysed games + their moments ─────────────────────
  const { data: games, error: gErr } = await supabase
    .from('diagnosis_games')
    .select('id, start_time_secs, increment_secs, opening_name, result, player_color, accuracy_user, blunder_count_user, mistake_count_user, inaccuracy_count_user, total_moves, played_at')
    .eq('user_id', userId)
    .not('analysed_at', 'is', null);
  if (gErr) throw error(500, gErr.message);

  const bucketGames = ((games ?? []) as TcGameRow[]).filter(
    (g) => bucketForGame(g.start_time_secs, g.increment_secs) === bucket
  );
  if (bucketGames.length === 0) {
    throw error(404, `No analysed ${bucket} games yet — import and analyse some games first.`);
  }

  const gameIds = bucketGames.map((g) => g.id);
  const { data: moments, error: mErr } = await supabase
    .from('diagnosis_moments')
    .select('id, game_id, move_number, played_move, best_move, moment_type, game_phase, position_state, win_change_pct, tags, player, time_spent_secs, clock_remaining_secs')
    .in('game_id', gameIds);
  if (mErr) throw error(500, mErr.message);
  const momentRows = moments ?? [];

  // ── Cache check (signature = bucket + exact analysed-moment set) ─────────
  const signature = `${bucket}:${sha(momentRows.map((m) => m.id).sort().join(','))}`;
  if (!body.force) {
    const { data: hit } = await supabase
      .from('diagnosis_summaries')
      .select('headline, summary, evidence, sample_warning, next_action, progress, stats, created_at')
      .eq('user_id', userId)
      .eq('signature', signature)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (hit) {
      return json({
        headline: hit.headline,
        summary: hit.summary,
        evidence: decodeEvidence(hit.evidence),
        sample_warning: hit.sample_warning,
        next_action: hit.next_action,
        progress: hit.progress,
        progress_delta: (hit.stats as any)?.progress_delta ?? null,
        hero_stat: (hit.stats as any)?.hero_stat ?? null,
        stats: hit.stats,
        cached: true,
        generated_at: hit.created_at,
      });
    }
  }

  // Cache miss → this generation bills quota (throws a structured 429).
  await enforceQuota({ userId, endpoint: 'narrative' });

  // ── Aggregate and compose ─────────────────────────────────────────────────
  const agg = aggregateBucket(bucket, bucketGames, momentRows as any);
  const n = bucketGames.length;
  const badMoments = momentRows.filter(
    (m) => m.player === 'user' && (m.moment_type === 'blunder' || m.moment_type === 'mistake')
  );
  const blunderCount = badMoments.filter((m) => m.moment_type === 'blunder').length;

  const topTag = agg.tag_breakdown[0] ?? null;
  const topPhase = Object.entries(agg.phase_breakdown as Record<string, number>)
    .sort((a, b) => b[1] - a[1])[0];

  const headline =
    (topTag && TAG_HEADLINES[topTag.tag]) ??
    (topPhase && topPhase[1] >= Math.max(3, badMoments.length * 0.4)
      ? `The ${topPhase[0]} is where your ${bucket} games go wrong`
      : `Your ${bucket} games: steady, with fixable leaks`);

  const summaryParts: string[] = [];
  summaryParts.push(
    `Across your last ${n} analysed ${bucket} ${n === 1 ? 'game' : 'games'} you averaged ` +
    `${agg.blunders_per_game.toFixed(1)} ${agg.blunders_per_game === 1 ? 'blunder' : 'blunders'} and ` +
    `${agg.mistakes_per_game.toFixed(1)} mistakes per game` +
    (agg.accuracy_avg !== null ? ` at ${agg.accuracy_avg.toFixed(0)}% accuracy` : '') + '.'
  );
  if (topTag && topTag.count >= 2) {
    const share = Math.round((100 * topTag.count) / Math.max(1, badMoments.length));
    summaryParts.push(
      `The single biggest pattern is ${topTag.label.toLowerCase()} — ${topTag.count} of your ` +
      `${badMoments.length} serious errors (${share}%).`
    );
  }
  const winningSlips = (agg.state_breakdown as Record<string, number>).winning ?? 0;
  if (winningSlips >= 3) {
    summaryParts.push(`${winningSlips} of those errors came in positions you were already winning.`);
  }
  const summary = summaryParts.join(' ');

  const evidence: EvidenceItem[] = [];
  for (const t of agg.tag_breakdown.slice(0, 2)) {
    evidence.push({
      label: t.label,
      text: `${t.count} in ${n} games (${t.per_game.toFixed(2)} per game).`,
    });
  }
  if (topPhase && topPhase[1] > 0) {
    evidence.push({
      label: 'Where it happens',
      text: `${topPhase[1]} of ${badMoments.length} serious errors fall in the ${topPhase[0]}.`,
    });
  }
  if (agg.top_opening && agg.top_opening.games >= 3) {
    evidence.push({
      label: agg.top_opening.name,
      text: `Your most-played opening: ${agg.top_opening.games} games, ` +
        `${Math.round(100 * agg.top_opening.win_rate)}% wins, ${agg.top_opening.blunders} blunders.`,
    });
  }

  const sample_warning =
    n < MIN_GAMES_SOLID
      ? `Based on only ${n} ${n === 1 ? 'game' : 'games'} — import more for a reliable read.`
      : null;

  const next_action =
    (topTag && TAG_ACTIONS[topTag.tag]) ??
    'Run today’s drill queue — every position in it is a mistake from your own games.';

  const hero_stat = topTag
    ? { value: `${topTag.count}`, label: `${topTag.label.toLowerCase()} in ${n} games` }
    : { value: `${blunderCount}`, label: `blunders in ${n} games` };

  // ── Progress vs the previous narrative for this bucket ───────────────────
  let progress: string | null = null;
  let progress_delta: { new_moves_since_previous: number; new_games_since_previous: number; previous_at: string } | null = null;
  const { data: prev } = await supabase
    .from('diagnosis_summaries')
    .select('stats, created_at')
    .eq('user_id', userId)
    .like('signature', `${bucket}:%`)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  const prevTotals = (prev?.stats as any)?.totals_user;
  if (prev && prevTotals && typeof prevTotals.analysed_games === 'number') {
    const newGames = Math.max(0, n - prevTotals.analysed_games);
    const newMoves = Math.max(0, bucketGames.reduce((a, g) => a + (g.total_moves ?? 0), 0) - (prevTotals.analysed_moves ?? 0));
    progress_delta = {
      new_games_since_previous: newGames,
      new_moves_since_previous: newMoves,
      previous_at: prev.created_at,
    };
    if (typeof prevTotals.blunders_per_game === 'number' && newGames > 0) {
      const before = prevTotals.blunders_per_game;
      const now = agg.blunders_per_game;
      progress =
        now < before - 0.05
          ? `Your blunder rate improved since last time: ${before.toFixed(1)} → ${now.toFixed(1)} per game.`
          : now > before + 0.05
            ? `Your blunder rate crept up since last time: ${before.toFixed(1)} → ${now.toFixed(1)} per game.`
            : 'Your blunder rate is holding steady since the last diagnosis.';
    }
  }

  // Example moments for the dashboard's error browser: worst first.
  const gameById = new Map(bucketGames.map((g) => [g.id, g]));
  const all_user_errors = badMoments
    .slice()
    .sort((a, b) => (b.win_change_pct ?? 0) - (a.win_change_pct ?? 0))
    .slice(0, 25)
    .map((m) => {
      const g = gameById.get(m.game_id);
      return {
        id: m.id,
        game_id: m.game_id,
        move_number: m.move_number,
        played_move: m.played_move,
        best_move: m.best_move,
        moment_type: m.moment_type,
        game_phase: m.game_phase,
        position_state: m.position_state,
        win_change_pct: m.win_change_pct,
        tags: m.tags ?? [],
        player_color: g?.player_color ?? 'white',
        time_spent_secs: m.time_spent_secs,
        clock_remaining_secs: m.clock_remaining_secs,
        opening: g?.opening_name ?? null,
      };
    });

  const by_tag: Record<string, { blunder: number; mistake: number }> = {};
  for (const m of badMoments) {
    for (const tag of m.tags ?? []) {
      by_tag[tag] ??= { blunder: 0, mistake: 0 };
      by_tag[tag][m.moment_type as 'blunder' | 'mistake'] += 1;
    }
  }

  const stats = {
    totals_user: {
      analysed_games: n,
      analysed_moments: bucketGames.reduce((a, g) => a + (g.total_moves ?? 0), 0),
      blunders_per_game: agg.blunders_per_game,
      blunder: blunderCount,
      mistake: badMoments.length - blunderCount,
    },
    by_tag,
    all_user_errors,
    by_opening: agg.top_opening ? [{
      opening: agg.top_opening.name,
      blunder: agg.top_opening.blunders,
      mistake: 0,
      total_games: agg.top_opening.games,
    }] : [],
    hero_stat,
    progress_delta,
  };

  const generated_at = new Date().toISOString();
  const { error: insErr } = await supabase.from('diagnosis_summaries').insert({
    user_id: userId,
    signature,
    headline,
    summary,
    evidence: evidence.map((e) => JSON.stringify(e)),
    sample_warning,
    next_action,
    progress,
    stats,
  });
  if (insErr) console.warn('[diagnosis/narrative] cache insert failed:', insErr.message);

  return json({
    headline,
    summary,
    evidence,
    sample_warning,
    next_action,
    progress,
    progress_delta,
    hero_stat,
    stats,
    cached: false,
    generated_at,
  });
};
