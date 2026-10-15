import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { getUserFromRequest } from '$lib/server/auth';
import { enforceQuota } from '$lib/server/quotas';
import { LUCENA_LESSON_SLUG, lucenaPracticeEnabled } from '$lib/server/lucenaPractice';

const db = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

interface PositionRow {
  id: string;
  fen: string;
  side_to_move: 'white' | 'black';
}

function shuffle<T>(values: T[]): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export const POST: RequestHandler = async ({ request }) => {
  if (!lucenaPracticeEnabled()) return json({ error: 'not_found' }, { status: 404 });
  const user = await getUserFromRequest(request);

  const result = await db
    .from('practice_positions')
    .select('id, fen, side_to_move')
    .eq('lesson_slug', LUCENA_LESSON_SLUG)
    .eq('approved', true)
    .limit(100)
    .returns<PositionRow[]>();
  if (result.error) {
    console.error('[lucena-practice] position load failed:', result.error.message);
    return json({ error: 'positions_unavailable' }, { status: 503 });
  }
  if ((result.data?.length ?? 0) < 5) {
    return json({ error: 'not_enough_approved_positions' }, { status: 503 });
  }
  // Do not spend the user's daily run until a playable approved set exists.
  if (user) await enforceQuota({ userId: user.id, endpoint: 'practice_run', subKey: 'lucena' });
  return json({ positions: shuffle(result.data!).slice(0, 5) }, { headers: { 'cache-control': 'no-store' } });
};
