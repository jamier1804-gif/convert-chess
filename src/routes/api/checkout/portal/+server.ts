// POST /api/checkout/portal — returns a one-time URL into the Lemon Squeezy
// customer portal where the user can update card, cancel, view invoices, etc.
// LS doesn't have a separate "create portal session" API like Stripe — they
// expose a signed URL on the customer object itself, fetched here.

import { json, error } from '@sveltejs/kit';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { env } from '$env/dynamic/private';
import { requireUser } from '$lib/server/auth';
import type { RequestHandler } from './$types';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);

  // Look up the user's LS customer id from their profile.
  const { data: profile } = await supabase
    .from('profiles')
    .select('lemonsqueezy_customer_id')
    .eq('user_id', user.id)
    .maybeSingle();
  const customerId = profile?.lemonsqueezy_customer_id;
  if (!customerId) {
    throw error(400, 'No active subscription to manage.');
  }

  const apiKey = env.LEMONSQUEEZY_API_KEY;
  if (!apiKey) throw error(500, 'Lemon Squeezy not configured.');

  const res = await fetch(`https://api.lemonsqueezy.com/v1/customers/${customerId}`, {
    headers: {
      'Accept':        'application/vnd.api+json',
      'Authorization': `Bearer ${apiKey}`,
    },
  });
  if (!res.ok) {
    throw error(502, `Could not fetch customer (${res.status})`);
  }
  const body = await res.json();
  const url  = body?.data?.attributes?.urls?.customer_portal;
  if (typeof url !== 'string') {
    throw error(502, 'Lemon Squeezy returned no portal URL.');
  }
  return json({ url });
};
