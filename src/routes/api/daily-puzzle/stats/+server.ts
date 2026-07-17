// Per-user daily-puzzle totals for the home-page card.
//
// GET /api/daily-puzzle/stats → { completed, firstTry }
//   completed = days the user has solved the daily puzzle
//   firstTry  = days solved on the first try (no wrong move, no hint)
//
// Requires auth. Two cheap head-count queries over the user's solve rows.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireUser } from '$lib/server/auth';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const GET: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);

  const [{ count: completed, error: cErr }, { count: firstTry, error: fErr }] = await Promise.all([
    supabase.from('daily_puzzle_solves').select('user_id', { count: 'exact', head: true })
      .eq('user_id', user.id),
    supabase.from('daily_puzzle_solves').select('user_id', { count: 'exact', head: true })
      .eq('user_id', user.id).eq('first_try', true),
  ]);
  if (cErr) throw error(500, `stats read: ${cErr.message}`);
  if (fErr) throw error(500, `stats read: ${fErr.message}`);

  return json({ completed: completed ?? 0, firstTry: firstTry ?? 0 });
};
