// Authenticated, read-only feed of verified billing conversions for GA4.
// The profile page calls this only on the checkout return (?welcome=premium)
// and only when analytics isn't declined, so trial_start fires for a trial
// the Lemon Squeezy webhook confirmed, never for a redirect alone.
// Do not expose user IDs, emails, checkout payloads or provider credentials.
import { json } from '@sveltejs/kit';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireUser } from '$lib/server/auth';
import { billingConversion, type BillingConversionRow } from '$lib/ga4ConversionRules';
import type { RequestHandler } from './$types';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const GET: RequestHandler = async ({ request }) => {
  const user = await requireUser(request); // Never accept a user ID supplied by the client.
  const { data, error } = await supabase
    .from('billing_events')
    .select('provider_key, kind, amount_cents, currency, test_mode')
    .eq('user_id', user.id)
    .eq('test_mode', false)
    .in('kind', ['trial_started', 'payment'])
    .order('occurred_at', { ascending: false })
    .limit(100);

  if (error) {
    console.error('[ga4-conversions] billing read failed:', error.message);
    return json({ error: 'billing_unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }

  const events = (data ?? [])
    .map((row) => billingConversion(row as BillingConversionRow))
    .filter((row) => row !== null);
  return json({ events }, { headers: { 'Cache-Control': 'private, no-store' } });
};
