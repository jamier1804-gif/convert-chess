// POST /api/diagnosis/transfer-puzzle — spec section 6, step 5. A different
// position testing the same thinking error the player just diagnosed, so
// the training sequence checks pattern recognition rather than move
// memorisation. See src/lib/server/transferPuzzle.ts for sourcing order
// (own games first, curated bank fallback, otherwise none).
//
// The moment must already have board_event/thinking_error computed (via
// /api/diagnosis/moment-facts or /api/diagnosis/explain) — if it hasn't been
// diagnosed yet, there's no pattern to transfer, so this returns null.
//
// Auth: Supabase Bearer token; the moment must belong to the caller.
// Body:     { momentId }
// Response: { puzzle: {...} | null }

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireUser } from '$lib/server/auth';
import { findTransferPuzzle } from '$lib/server/transferPuzzle';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const body = await request.json().catch(() => ({}));
  const momentId: string | undefined = body?.momentId;
  if (!momentId) throw error(400, 'momentId required');

  const { data: moment, error: readErr } = await supabase
    .from('diagnosis_moments')
    .select('id, user_id, board_event, thinking_error')
    .eq('id', momentId)
    .maybeSingle();
  if (readErr) throw error(500, `moment read: ${readErr.message}`);
  if (!moment) throw error(404, 'moment not found');
  if (moment.user_id !== user.id) throw error(403, 'not your moment');
  if (!moment.board_event || !moment.thinking_error) {
    return json({ puzzle: null });
  }

  const puzzle = await findTransferPuzzle(user.id, momentId, moment.thinking_error, moment.board_event);
  return json({ puzzle });
};
