// Per-user cross-device progress + stats blob.
//
// GET /api/progress            → { data: <blob> }   (empty object if none yet)
// PUT /api/progress { data }   → upserts the blob, → { ok: true }
//
// Requires auth. The client owns the merge (union local ∪ server on login, then
// debounce-writes). The server just stores and returns the latest blob.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireUser } from '$lib/server/auth';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Guard against a runaway blob filling the table. Real progress (completed-drill
// ids, a handful of stat objects, countdown bests) is a few KB; 512 KB is huge.
const MAX_BLOB_BYTES = 512_000;

export const GET: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const { data, error: readErr } = await supabase
    .from('user_progress')
    .select('data')
    .eq('user_id', user.id)
    .maybeSingle();
  if (readErr) throw error(500, `progress read: ${readErr.message}`);
  return json({ data: data?.data ?? {} });
};

export const PUT: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const body = await request.json().catch(() => null);
  const data = body?.data;
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw error(400, 'data (object) required');
  }
  if (JSON.stringify(data).length > MAX_BLOB_BYTES) {
    throw error(413, 'progress blob too large');
  }

  const { error: upErr } = await supabase
    .from('user_progress')
    .upsert(
      { user_id: user.id, data, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' },
    );
  if (upErr) throw error(500, `progress write: ${upErr.message}`);
  return json({ ok: true });
};
