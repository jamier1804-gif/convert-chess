// GET /api/diagnosis/patterns?userId=...
//
// Groups the user's diagnosed moments (board_event + thinking_error already
// computed by /api/diagnosis/moment-facts or /api/diagnosis/explain) into
// recurring MistakePattern rows, ranked by weightedPatternScore — "you often
// move a piece without checking what it was defending" instead of a list of
// individually-labelled blunders. See src/lib/server/patternAggregation.ts.
//
// Stateless; no writes. Only counts the player's OWN moves (player='user')
// and only moments that have actually been opened/diagnosed — a moment that
// was never drilled contributes nothing until it is.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { aggregatePatterns, type PatternMomentRow } from '$lib/server/patternAggregation';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const GET: RequestHandler = async ({ url }) => {
  const userId = url.searchParams.get('userId');
  if (!userId) throw error(400, 'userId required');

  const { data, error: readErr } = await supabase
    .from('diagnosis_moments')
    .select('id, board_event, board_event_summary, thinking_error, thinking_error_summary, diagnosis_confidence, severity, created_at')
    .eq('user_id', userId)
    .eq('player', 'user')
    .not('facts_computed_at', 'is', null)
    .order('created_at', { ascending: false })
    .limit(2000);
  if (readErr) throw error(500, readErr.message);

  const patterns = aggregatePatterns((data ?? []) as PatternMomentRow[]);
  return json({ patterns, diagnosed_moment_count: data?.length ?? 0 });
};
