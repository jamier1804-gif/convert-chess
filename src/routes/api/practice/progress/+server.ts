import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { getUserFromRequest } from '$lib/server/auth';
import { approvedPositions } from '$lib/server/practicePositions';
import { masteredPositionIds, type PracticeAttemptRow } from '$lib/server/practiceProgress';
import { isPracticeThemeId } from '$lib/practice/themes';

const db = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const noStore = { 'cache-control': 'no-store' };

export const GET: RequestHandler = async ({ request, url }) => {
  const theme = url.searchParams.get('theme');
  if (!isPracticeThemeId(theme)) return json({ error: 'invalid_theme' }, { status: 400 });
  const user = await getUserFromRequest(request);
  let ids: string[];
  try {
    ids = (await approvedPositions(theme, 1000)).map((position) => position.id);
  } catch {
    return json({ error: 'progress_unavailable' }, { status: 503 });
  }
  if (!user) return json({ mastered: null, total: ids.length }, { headers: noStore });
  if (!ids.length) return json({ mastered: 0, total: 0 }, { headers: noStore });

  const attempts = await db
    .from('practice_attempts')
    .select('position_id, created_at')
    .eq('user_id', user.id)
    .eq('success', true)
    .in('position_id', ids)
    .returns<PracticeAttemptRow[]>();
  if (attempts.error) return json({ error: 'progress_unavailable' }, { status: 503 });
  return json({ mastered: masteredPositionIds(attempts.data ?? []).size, total: ids.length }, { headers: noStore });
};
