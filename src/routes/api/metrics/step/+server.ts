// POST /api/metrics/step { step, campaign } → 204
//
// Adds one to today's anonymous count for a funnel step (see
// $lib/funnelSteps.ts). Stores no identifier: the IP is only used in
// memory for rate limiting and is never written anywhere. Always answers
// 204 so a failed count can't affect the page or reveal anything.

import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { isFunnelStep, normalizeCampaign } from '$lib/funnelSteps';
import { isDeclaredCrawler } from '$lib/server/analyticsIngest';
import { checkRateLimit } from '$lib/server/rateLimit';
import type { RequestHandler } from './$types';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const noContent = () => new Response(null, { status: 204 });

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  if (isDeclaredCrawler(request.headers.get('user-agent'))) return noContent();
  let ip = 'unknown';
  try { ip = getClientAddress(); } catch { /* proxied without an address */ }
  if (!checkRateLimit(`funnel-step:${ip}`, 120, 60_000)) return noContent();

  let payload: unknown;
  try { payload = await request.json(); } catch { return noContent(); }
  const { step, campaign } = (payload ?? {}) as { step?: unknown; campaign?: unknown };
  if (!isFunnelStep(step)) return noContent();

  const { error } = await supabase.rpc('increment_funnel_step', {
    p_step: step,
    p_campaign: normalizeCampaign(campaign),
  });
  // Missing until supabase/20261014_funnel_step_counts.sql has run.
  if (error && error.code !== 'PGRST202' && error.code !== '42P01') console.error('[funnel-step]', error.message);
  return noContent();
};
