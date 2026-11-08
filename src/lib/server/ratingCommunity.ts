import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { buildCommunityStats, type CommunityStats } from '$lib/journey/community';

const db = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const CACHE_MS = 60 * 60 * 1000;
const MAX_ROWS = 20_000;
const PAGE = 1000;
let cache: { at: number; stats: CommunityStats | null } | null = null;

/**
 * Every player's first finished rating test, as averages and a
 * histogram. First test only: retests climb as people learn, and counting
 * them would make "the average" drift above what a newcomer should expect.
 * Cached an hour; the pages that show it are cached that long anyway.
 */
export async function ratingCommunityStats(): Promise<CommunityStats | null> {
  const hit = cache;
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.stats;
  // Supabase returns at most 1000 rows a request, so page through them.
  const rows: { user_id: string | null; guest_token_hash: string | null; score: number }[] = [];
  for (let from = 0; from < MAX_ROWS; from += PAGE) {
    const { data, error } = await db
      .from('level_exams')
      .select('user_id, guest_token_hash, score')
      .eq('kind', 'rating')
      .not('finished_at', 'is', null)
      .not('score', 'is', null)
      .order('started_at', { ascending: true })
      .range(from, from + PAGE - 1);
    if (error || !data) {
      console.warn('[community] rating stats failed:', error?.message);
      return hit?.stats ?? null;
    }
    rows.push(...data);
    if (data.length < PAGE) break;
  }
  const firstByOwner = new Map<string, number>();
  for (const row of rows) {
    const owner = row.user_id ? `u:${row.user_id}` : row.guest_token_hash ? `g:${row.guest_token_hash}` : null;
    if (owner && !firstByOwner.has(owner)) firstByOwner.set(owner, Number(row.score));
  }
  const stats = buildCommunityStats([...firstByOwner.values()]);
  cache = { at: Date.now(), stats };
  return stats;
}
