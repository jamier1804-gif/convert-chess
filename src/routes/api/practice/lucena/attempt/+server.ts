import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { getUserFromRequest } from '$lib/server/auth';
import { LUCENA_LESSON_SLUG, lucenaPracticeEnabled } from '$lib/server/lucenaPractice';

const db = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const POST: RequestHandler = async ({ request }) => {
  if (!lucenaPracticeEnabled()) return json({ error: 'not_found' }, { status: 404 });
  const user = await getUserFromRequest(request);
  if (!user) return json({ saved: false });
  const body = await request.json().catch(() => null);
  if (typeof body?.positionId !== 'string' || typeof body?.success !== 'boolean') {
    return json({ error: 'invalid_attempt' }, { status: 400 });
  }
  const failedAtPly = body.success
    ? null
    : Number.isInteger(body.failedAtPly) && body.failedAtPly >= 1 && body.failedAtPly <= 80
      ? body.failedAtPly
      : null;
  const position = await db
    .from('practice_positions')
    .select('id')
    .eq('id', body.positionId)
    .eq('lesson_slug', LUCENA_LESSON_SLUG)
    .eq('approved', true)
    .maybeSingle();
  if (position.error || !position.data) return json({ error: 'position_not_found' }, { status: 404 });

  const inserted = await db.from('practice_attempts').insert({
    user_id: user.id,
    position_id: body.positionId,
    success: body.success,
    failed_at_ply: failedAtPly,
  });
  if (inserted.error) {
    console.error('[lucena-practice] attempt save failed:', inserted.error.message);
    return json({ error: 'save_failed' }, { status: 503 });
  }
  return json({ saved: true });
};
