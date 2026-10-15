import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { getUserFromRequest } from '$lib/server/auth';
import { LUCENA_LESSON_SLUG, lucenaPracticeEnabled } from '$lib/server/lucenaPractice';
import { masteredPositionIds, type PracticeAttemptRow } from '$lib/server/practiceProgress';

const db = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const GET: RequestHandler = async ({ request }) => {
  if (!lucenaPracticeEnabled()) return json({ error: 'not_found' }, { status: 404 });
  const user = await getUserFromRequest(request);
  const positions = await db
    .from('practice_positions')
    .select('id')
    .eq('lesson_slug', LUCENA_LESSON_SLUG)
    .eq('approved', true);
  if (positions.error) return json({ error: 'progress_unavailable' }, { status: 503 });
  if (!user) return json({ mastered: null, total: positions.data.length }, { headers: { 'cache-control': 'no-store' } });

  const ids = positions.data.map((position) => position.id);
  if (!ids.length) return json({ mastered: 0, total: 0 }, { headers: { 'cache-control': 'no-store' } });
  const attempts = await db
    .from('practice_attempts')
    .select('position_id, created_at')
    .eq('user_id', user.id)
    .eq('success', true)
    .in('position_id', ids)
    .returns<PracticeAttemptRow[]>();
  if (attempts.error) return json({ error: 'progress_unavailable' }, { status: 503 });
  return json({
    mastered: masteredPositionIds(attempts.data ?? []).size,
    total: ids.length,
  }, { headers: { 'cache-control': 'no-store' } });
};
