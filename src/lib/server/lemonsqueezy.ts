// Lemon Squeezy integration. Two responsibilities:
//   1. Create a hosted checkout URL for a given user + variant (monthly/yearly).
//   2. Verify webhook signatures from LS so we can trust their event payloads.
//
// All env vars are validated at module load so missing config fails fast
// instead of producing weird 500s deep in a request.

import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '$env/dynamic/private';
import type { CheckoutAttribution } from '$lib/attribution';

const API_BASE = 'https://api.lemonsqueezy.com/v1';

// Read lazily — `env.X` evaluates each access, so a deploy with new vars
// picks them up without a restart of the dev server.
function need(name: string): string {
  const v = env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

export interface CheckoutArgs {
  userId:     string;
  userEmail:  string;
  variantId:  string;
  // Where to send the user after checkout completes.
  successUrl: string;
  cadence: 'monthly' | 'yearly';
  priceVariant: 'control' | 'high';
  attribution: CheckoutAttribution;
}

// The checkout's `custom` payload, echoed back on every webhook — it carries
// our user_id so the webhook can match the subscription to the right profile
// row. Lemon Squeezy rejects the whole checkout (422) unless every value is a
// string, so booleans go through as 'true' / 'false'.
export function checkoutCustomData(args: CheckoutArgs): Record<string, string> {
  const custom: Record<string, string> = {
    user_id: args.userId,
    cadence: args.cadence,
    price_variant: args.priceVariant,
  };
  for (const [key, value] of Object.entries(args.attribution)) if (value) custom[key] = value;
  return custom;
}

// Creates a hosted checkout session via the LS API and returns the URL.
export async function createCheckout(args: CheckoutArgs): Promise<string> {
  const apiKey  = need('LEMONSQUEEZY_API_KEY');
  const storeId = need('LEMONSQUEEZY_STORE_ID');

  const body = {
    data: {
      type: 'checkouts',
      attributes: {
        checkout_data: {
          email: args.userEmail,
          custom: checkoutCustomData(args),
        },
        product_options: {
          redirect_url: args.successUrl,
          // Show only the chosen variant on the LS page (not the whole product).
          enabled_variants: [Number(args.variantId)],
        },
      },
      relationships: {
        store:   { data: { type: 'stores',   id: String(storeId)        } },
        variant: { data: { type: 'variants', id: String(args.variantId) } },
      },
    },
  };

  const res = await fetch(`${API_BASE}/checkouts`, {
    method: 'POST',
    headers: {
      'Accept':        'application/vnd.api+json',
      'Content-Type':  'application/vnd.api+json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Lemon Squeezy checkout creation failed (${res.status}): ${txt}`);
  }
  const json = await res.json();
  const url  = json?.data?.attributes?.url;
  if (typeof url !== 'string') {
    throw new Error('Lemon Squeezy returned no checkout URL');
  }
  return url;
}

// Cancels a subscription immediately (not "at period end" — used for
// account deletion, where continuing to bill someone with no account left
// to manage the subscription from would be indefensible). Best-effort:
// callers should swallow failures rather than block deletion on them.
export async function cancelSubscription(subscriptionId: string): Promise<void> {
  const apiKey = need('LEMONSQUEEZY_API_KEY');
  const res = await fetch(`${API_BASE}/subscriptions/${subscriptionId}`, {
    method: 'DELETE',
    headers: {
      'Accept':        'application/vnd.api+json',
      'Authorization': `Bearer ${apiKey}`,
    },
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Lemon Squeezy subscription cancel failed (${res.status}): ${txt}`);
  }
}

// HMAC-SHA256 verification of webhook payloads. LS sends the signature in
// the `X-Signature` header; we compute the same over the raw request body
// and compare in constant time.
export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  if (!signature) return false;
  const secret = need('LEMONSQUEEZY_WEBHOOK_SECRET');
  const digest = createHmac('sha256', secret).update(rawBody).digest('hex');
  try {
    return timingSafeEqual(Buffer.from(digest, 'hex'), Buffer.from(signature, 'hex'));
  } catch {
    return false;
  }
}

// Returns 'monthly' | 'yearly' | null based on which configured variant id
// the event's variant_id matches. Centralised so the webhook handler doesn't
// re-check env vars on every event.
export function classifyVariant(variantId: number | string | null | undefined): 'monthly' | 'yearly' | null {
  const id = variantId == null ? '' : String(variantId);
  if (!id) return null;
  if (id === env.LEMONSQUEEZY_MONTHLY_VARIANT_ID) return 'monthly';
  if (id === env.LEMONSQUEEZY_YEARLY_VARIANT_ID)  return 'yearly';
  if (id === env.LEMONSQUEEZY_MONTHLY_VARIANT_ID_HIGH) return 'monthly';
  if (id === env.LEMONSQUEEZY_YEARLY_VARIANT_ID_HIGH)  return 'yearly';
  return null;
}
