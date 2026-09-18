// Server-side cache for /api/analyze — see supabase/analyze_cache.sql.
//
// Caches the full, unscoped AccountAnalysis (computed at the Premium game
// limit) keyed by platform+username. Callers slice/scope the cached result
// per their own tier, so one row serves everyone. Best-effort throughout:
// a cache failure must never break analysis, only slow it back down to a
// fresh pull.

import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import type { AccountAnalysis } from '$lib/import';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Long enough to absorb bursts (a popular streamer's username getting hit
// repeatedly) without serving stale-feeling diagnoses — a player's endgame
// tendencies don't meaningfully change in 20 minutes.
const TTL_MS = 20 * 60 * 1000;

export async function getCachedAnalysis(
  platform: string,
  username: string,
): Promise<AccountAnalysis | null> {
  try {
    // supabase-js reports a failed query as { error }, not a thrown
    // exception — a missing table, an RLS denial, a bad column name all
    // come back this way. The try/catch alone only ever caught network-
    // level failures, so a real query error was silently treated as "no
    // rows" instead of being logged.
    const { data, error } = await supabase
      .from('analyze_cache')
      .select('result, created_at')
      .eq('platform', platform)
      .eq('username', username)
      .maybeSingle<{ result: AccountAnalysis; created_at: string }>();
    if (error) {
      console.warn('[analyzeCache] read failed:', error.message);
      return null;
    }
    if (!data) return null;
    const age = Date.now() - new Date(data.created_at).getTime();
    if (age > TTL_MS) return null;
    return data.result;
  } catch (e: any) {
    console.warn('[analyzeCache] read failed:', e?.message ?? e);
    return null;
  }
}

export async function setCachedAnalysis(
  platform: string,
  username: string,
  result: AccountAnalysis,
): Promise<void> {
  try {
    const { error } = await supabase
      .from('analyze_cache')
      .upsert({ platform, username, result, created_at: new Date().toISOString() });
    if (error) console.warn('[analyzeCache] write failed:', error.message);
  } catch (e: any) {
    console.warn('[analyzeCache] write failed:', e?.message ?? e);
  }
}
