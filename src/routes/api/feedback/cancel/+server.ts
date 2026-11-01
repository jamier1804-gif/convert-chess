// GET /api/feedback/cancel?r=<reason> — the one-tap answers in the
// cancellation email. Adds one to that reason's anonymous daily count (no
// account or identifier is stored) and shows a thank-you page.

import { redirect } from '@sveltejs/kit';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { cancelReasonStep, isCancelReason } from '$lib/cancelReasons';
import { checkRateLimit } from '$lib/server/rateLimit';
import type { RequestHandler } from './$types';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const GET: RequestHandler = async ({ url, getClientAddress }) => {
  const reason = url.searchParams.get('r');
  let ip = 'unknown';
  try { ip = getClientAddress(); } catch { /* proxied without an address */ }
  if (isCancelReason(reason) && checkRateLimit(`cancel-feedback:${ip}`, 5, 3_600_000)) {
    const { error } = await supabase.rpc('increment_funnel_step', { p_step: cancelReasonStep(reason), p_campaign: '(none)' });
    if (error) console.error('[cancel-feedback]', error.message);
  }
  redirect(303, '/feedback/thanks');
};
