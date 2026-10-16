// Admin review of generated practice positions. Positions are generated with
// approved=false; nothing is served to learners until a reviewer approves it
// here. Rejecting keeps the row (so a re-run of the generator can't quietly
// re-add it as pending) with approved=false and reviewed_at set.

import { json } from '@sveltejs/kit';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireAdmin } from '$lib/server/admin';
import { clearPracticePositionCaches } from '$lib/server/practicePositions';
import { isPracticeThemeId } from '$lib/practice/themes';
import type { RequestHandler } from './$types';

const db = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const STATUSES = new Set(['pending', 'approved', 'rejected', 'all']);

export const GET: RequestHandler = async ({ request, url }) => {
  await requireAdmin(request);
  const theme = url.searchParams.get('theme');
  const status = url.searchParams.get('status') ?? 'pending';
  if (!isPracticeThemeId(theme) || !STATUSES.has(status)) return json({ error: 'invalid_filter' }, { status: 400 });

  let query = db
    .from('practice_positions')
    .select('id, fen, theme, level, side_to_play, side_to_move, expected_result, approved, reviewed_at, created_at')
    .eq('theme', theme)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true })
    .limit(500);
  if (status === 'approved') query = query.eq('approved', true);
  if (status === 'pending') query = query.eq('approved', false).is('reviewed_at', null);
  if (status === 'rejected') query = query.eq('approved', false).not('reviewed_at', 'is', null);
  const result = await query;
  if (result.error) return json({ error: 'load_failed', message: result.error.message }, { status: 503 });

  const counts = await db.from('practice_positions').select('approved, reviewed_at').eq('theme', theme);
  const all = counts.data ?? [];
  return json({
    positions: result.data,
    counts: {
      approved: all.filter((row) => row.approved).length,
      pending: all.filter((row) => !row.approved && !row.reviewed_at).length,
      rejected: all.filter((row) => !row.approved && row.reviewed_at).length,
    },
  }, { headers: { 'cache-control': 'no-store' } });
};

export const POST: RequestHandler = async ({ request }) => {
  await requireAdmin(request);
  const body = await request.json().catch(() => null);
  const decision = body?.decision;
  if (typeof body?.id !== 'string' || !['approve', 'reject', 'reset'].includes(decision)) {
    return json({ error: 'invalid_decision' }, { status: 400 });
  }
  const update = decision === 'approve'
    ? { approved: true, reviewed_at: new Date().toISOString() }
    : decision === 'reject'
      ? { approved: false, reviewed_at: new Date().toISOString() }
      : { approved: false, reviewed_at: null };
  const result = await db.from('practice_positions').update(update).eq('id', body.id).select('id, approved, reviewed_at').maybeSingle();
  if (result.error) return json({ error: 'save_failed', message: result.error.message }, { status: 503 });
  if (!result.data) return json({ error: 'not_found' }, { status: 404 });
  clearPracticePositionCaches();
  return json({ position: result.data });
};
