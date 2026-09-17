// POST /api/lemonsqueezy/webhook — receives subscription lifecycle events
// from Lemon Squeezy and keeps profiles.tier + subscription_* in sync.
//
// Security: validates HMAC signature on the raw body before doing anything.
// Anything that doesn't verify is rejected with 401 — no exceptions, even
// if it looks "obviously" legit, because that's exactly how a spoofed
// upgrade-to-Premium attack would look.
//
// Idempotency: every handler does an upsert keyed on user_id, so replays
// are safe. LS may retry on transient failures.

import { json, error } from '@sveltejs/kit';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { verifyWebhookSignature } from '$lib/server/lemonsqueezy';
import type { RequestHandler } from './$types';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Map LS subscription status → our `subscription_status` column. We collapse
// LS's longer vocabulary into the four states the rest of the app cares about.
export function mapStatus(s: string | null | undefined): 'active' | 'past_due' | 'cancelled' | 'expired' {
  switch (s) {
    case 'on_trial':
    case 'active':              return 'active';
    case 'past_due':
    case 'unpaid':              return 'past_due';
    case 'cancelled':           return 'cancelled';
    case 'expired':
    case 'paused':
    default:                    return 'expired';
  }
}

// Effective tier — Premium for any non-expired state, free otherwise. The
// runtime tier resolver in quotas.ts double-checks this against trial dates
// so we don't need to be perfectly precise here.
export function tierFor(status: 'active' | 'past_due' | 'cancelled' | 'expired'): 'free' | 'premium' {
  return status === 'active' || status === 'past_due' ? 'premium' : 'free';
}

export const POST: RequestHandler = async ({ request }) => {
  // 1. Verify signature against the raw body BEFORE parsing JSON.
  const raw = await request.text();
  const sig = request.headers.get('x-signature');
  if (!verifyWebhookSignature(raw, sig)) {
    throw error(401, 'Invalid signature');
  }

  let event: any;
  try { event = JSON.parse(raw); }
  catch { throw error(400, 'Invalid JSON'); }

  const eventName: string = event?.meta?.event_name ?? '';
  const userId: string | null = event?.meta?.custom_data?.user_id ?? null;
  if (!userId) {
    // Spurious event with no user attribution (e.g. order without
    // custom_data). Acknowledge so LS doesn't retry forever.
    console.warn('[ls-webhook] no user_id in custom_data, ignoring:', eventName);
    return json({ ok: true });
  }

  const attrs = event?.data?.attributes ?? {};
  const status = mapStatus(attrs.status);
  const tier   = tierFor(status);

  // Subscription events all share the same shape — collapse them into one
  // upsert with the latest known state.
  switch (eventName) {
    case 'subscription_created':
    case 'subscription_updated':
    case 'subscription_resumed':
    case 'subscription_payment_success':
    case 'subscription_cancelled':
    case 'subscription_expired':
    case 'subscription_paused':
    case 'subscription_unpaused': {
      const subscriptionId = String(event?.data?.id ?? '');
      const customerId     = attrs.customer_id ? String(attrs.customer_id) : null;
      const trialEndsAt    = attrs.trial_ends_at ?? null;     // ISO string from LS or null
      const renewsAt       = attrs.renews_at      ?? null;
      const endsAt         = attrs.ends_at        ?? null;    // set after cancellation

      // After cancellation LS sets ends_at; the user keeps Premium until that
      // date. We honour that by keeping tier=premium until ends_at < now (the
      // runtime resolver in quotas.ts will reject after that date).
      const effectiveTier = status === 'cancelled' && endsAt && Date.parse(endsAt) > Date.now()
        ? 'premium'
        : tier;

      const { error: dbErr } = await supabase
        .from('profiles')
        .update({
          tier:                          effectiveTier,
          trial_ends_at:                 trialEndsAt,
          subscription_renews_at:        renewsAt,
          subscription_status:           status,
          subscription_ends_at:          endsAt,
          lemonsqueezy_customer_id:      customerId,
          lemonsqueezy_subscription_id:  subscriptionId,
        })
        .eq('user_id', userId);

      if (dbErr) {
        console.error('[ls-webhook] profile update failed:', dbErr.message);
        // Return 500 so LS retries — better than silently dropping.
        throw error(500, 'Profile sync failed');
      }
      break;
    }

    case 'order_created':
    case 'order_refunded':
      // One-time orders (none today, but logged for visibility if you add
      // them later — lifetime purchases, gift cards, etc.).
      console.log('[ls-webhook] order event:', eventName, 'user:', userId);
      break;

    default:
      console.log('[ls-webhook] unhandled event:', eventName);
  }

  return json({ ok: true });
};
