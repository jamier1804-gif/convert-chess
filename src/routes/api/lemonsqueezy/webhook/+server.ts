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
import { mapStatus, tierFor } from '$lib/server/lemonsqueezyStatus';
import type { RequestHandler } from './$types';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function recordRevenueEvent(
  name: string,
  userId: string,
  custom: Record<string, unknown>,
  event: any,
): Promise<void> {
  // Subscription state is required to deliver the paid service, but copying
  // billing events into product analytics is optional and follows the
  // consent choice carried through this checkout.
  if (custom.analytics_consent !== true && custom.analytics_consent !== 'true') return;
  const anonymousId = typeof custom.anonymous_id === 'string'
    ? custom.anonymous_id.slice(0, 64)
    : `user:${userId}`;
  const { error: analyticsError } = await supabase.from('analytics_events').insert({
    event: name,
    anonymous_id: anonymousId,
    user_id: userId,
    environment: 'production',
    path: '/api/lemonsqueezy/webhook',
    props: {
      cadence: custom.cadence ?? null,
      price_variant: custom.price_variant ?? 'control',
      webhook_event_id: event?.meta?.webhook_id ?? event?.data?.id ?? null,
      variant_id: event?.data?.attributes?.variant_id ?? null,
    },
  });
  if (analyticsError) console.warn('[ls-webhook] analytics insert failed:', analyticsError.message);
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
  const customData: Record<string, unknown> = event?.meta?.custom_data ?? {};
  const userId: string | null = typeof customData.user_id === 'string' ? customData.user_id : null;
  if (!userId) {
    // Spurious event with no user attribution (e.g. order without
    // custom_data). Acknowledge so LS doesn't retry forever.
    console.warn('[ls-webhook] no user_id in custom_data, ignoring:', eventName);
    return json({ ok: true });
  }

  const dataType = event?.data?.type ?? '';
  const attrs = event?.data?.attributes ?? {};
  const status = mapStatus(attrs.status);
  const tier   = tierFor(status);

  // Real subscription-lifecycle events (created/updated/cancelled/etc.) all
  // share the same shape — collapse them into one upsert with the latest
  // known state.
  //
  // subscription_payment_success is NOT one of these despite the name: its
  // `data` is a subscription-invoice resource, not the subscription itself
  // (data.type === 'subscription-invoices'), so attrs.status/data.id don't
  // mean what this branch assumes — reading them produced 'expired'/wrong-id
  // and silently clobbered the correct state subscription_created/updated
  // had just written moments earlier, because this event fires last. Gate
  // on the actual payload shape (not just the event name) so any other
  // invoice-shaped event sharing the subscription_* naming is safe too.
  const isSubscriptionResource = dataType === 'subscriptions';

  switch (eventName) {
    case 'subscription_created':
    case 'subscription_updated':
    case 'subscription_resumed':
    case 'subscription_cancelled':
    case 'subscription_expired':
    case 'subscription_paused':
    case 'subscription_unpaused': {
      if (!isSubscriptionResource) {
        console.warn('[ls-webhook] unexpected data.type for', eventName, ':', dataType, '— skipping');
        break;
      }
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

      // Upsert, not update: a profiles row only exists once the player has
      // saved a profile field, so a buyer who never did has none. An update
      // matched zero rows without an error and left them on Free after
      // paying. On conflict only these columns change; name, avatar and the
      // rest are left alone (new rows take the column defaults).
      const { error: dbErr } = await supabase
        .from('profiles')
        .upsert({
          user_id:                       userId,
          tier:                          effectiveTier,
          trial_ends_at:                 trialEndsAt,
          subscription_renews_at:        renewsAt,
          subscription_status:           status,
          subscription_ends_at:          endsAt,
          lemonsqueezy_customer_id:      customerId,
          lemonsqueezy_subscription_id:  subscriptionId,
        }, { onConflict: 'user_id' });

      if (dbErr) {
        console.error('[ls-webhook] profile update failed:', dbErr.message);
        // Return 500 so LS retries — better than silently dropping.
        throw error(500, 'Profile sync failed');
      }

      if (eventName === 'subscription_created') {
        await recordRevenueEvent(attrs.status === 'on_trial' ? 'trial_started' : 'checkout_paid', userId, customData, event);
      }

      break;
    }

    case 'order_created':
    case 'order_refunded':
      // One-time orders (none today, but logged for visibility if you add
      // them later — lifetime purchases, gift cards, etc.).
      console.log('[ls-webhook] order event:', eventName, 'user:', userId);
      break;

    case 'subscription_payment_success':
      await recordRevenueEvent('checkout_paid', userId, customData, event);
      console.log('[ls-webhook] payment event:', eventName, 'user:', userId);
      break;
    case 'subscription_payment_failed':
      await recordRevenueEvent('payment_failed', userId, customData, event);
      console.log('[ls-webhook] payment event:', eventName, 'user:', userId);
      break;
    case 'subscription_payment_recovered':
      await recordRevenueEvent('payment_recovered', userId, customData, event);
      console.log('[ls-webhook] payment event:', eventName, 'user:', userId);
      break;
    case 'subscription_payment_refunded':
      await recordRevenueEvent('payment_refunded', userId, customData, event);
      // Invoice events, not subscription-state events — see the comment
      // above the switch. subscription_created/updated already cover the
      // actual state change; these are purely informational here.
      console.log('[ls-webhook] payment event:', eventName, 'user:', userId);
      break;

    default:
      console.log('[ls-webhook] unhandled event:', eventName);
  }

  return json({ ok: true });
};
