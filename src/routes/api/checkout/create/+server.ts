// POST /api/checkout/create — returns a Lemon Squeezy hosted checkout URL
// for the signed-in user, for the yearly Premium variant (the only plan on sale).
// The client then redirects window.location to the returned URL.

import { json, error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { dev } from '$app/environment';
import { requireUser } from '$lib/server/auth';
import { getEffectiveTier } from '$lib/server/quotas';
import { createCheckout } from '$lib/server/lemonsqueezy';
import { checkoutSuccessPath } from '$lib/checkoutReturn';
import { asPricingBucket, resolveVariantId } from '$lib/server/pricingVariant';
import { SITE_URL } from '$lib/siteUrl';
import type { RequestHandler } from './$types';

interface ReqBody {
  variant: 'monthly' | 'yearly';
  returnTo?: string;
  /** Which pricing-experiment bucket the client was shown — see
   *  $lib/experiments/pricing.ts. Anything but 'high' resolves to control. */
  priceVariant?: string;
  anonymousId?: string;
  analyticsConsent?: boolean;
}

export const POST: RequestHandler = async ({ request, url }) => {
  const user = await requireUser(request);
  if (!user.email) {
    throw error(400, 'Account email required for checkout — please verify your email.');
  }
  // A second checkout would start a second subscription and bill twice.
  // Premium (paid, mid-trial, or cancelled but still paid up) manages its
  // plan in the Lemon Squeezy portal instead.
  if (await getEffectiveTier(user.id) === 'premium') {
    throw error(409, 'You already have Premium. Manage your plan from your Account page.');
  }

  let body: ReqBody;
  try { body = await request.json(); }
  catch { throw error(400, 'Invalid JSON'); }

  // Yearly is the only plan on sale. The monthly variant stays active in
  // Lemon Squeezy for an existing subscriber, but new checkouts never use it.
  const cadence = 'yearly' as const;
  const priceBucket = asPricingBucket(body.priceVariant);
  const variantId = resolveVariantId(
    {
      control: { monthly: env.LEMONSQUEEZY_MONTHLY_VARIANT_ID, yearly: env.LEMONSQUEEZY_YEARLY_VARIANT_ID },
      // Unset until a real higher-price experiment is configured in Lemon
      // Squeezy — resolveVariantId falls back to control until then, so
      // this is inert by default (see $lib/experiments/pricing.ts).
      high: { monthly: env.LEMONSQUEEZY_MONTHLY_VARIANT_ID_HIGH, yearly: env.LEMONSQUEEZY_YEARLY_VARIANT_ID_HIGH },
    },
    priceBucket,
    cadence,
  );
  if (!variantId) {
    throw error(500, 'Checkout not configured — Lemon Squeezy variant IDs missing.');
  }

  // Return buyers to the product surface that initiated checkout. Only a
  // small allowlist is accepted, so this can never become an open redirect.
  // Local development keeps its own origin; production always uses the
  // canonical domain rather than trusting a proxy Host header.
  const successUrl = `${dev ? url.origin : SITE_URL}${checkoutSuccessPath(body.returnTo)}`;

  try {
    const checkoutUrl = await createCheckout({
      userId:     user.id,
      userEmail:  user.email,
      variantId,
      successUrl,
      cadence,
      priceVariant: priceBucket,
      anonymousId: typeof body.anonymousId === 'string' && body.anonymousId.length <= 64
        ? body.anonymousId
        : `user:${user.id}`,
      analyticsConsent: body.analyticsConsent === true,
    });
    return json({ url: checkoutUrl });
  } catch (e: any) {
    console.error('[checkout] LS error:', e?.message ?? e);
    throw error(502, 'Could not create checkout session — please try again.');
  }
};
