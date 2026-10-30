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
import { sanitizeAttribution, type CheckoutAttribution } from '$lib/attribution';
import type { RequestHandler } from './$types';

interface ReqBody {
  variant: 'monthly' | 'yearly';
  returnTo?: string;
  /** Which pricing-experiment bucket the client was shown — see
   *  $lib/experiments/pricing.ts. Anything but 'high' resolves to control. */
  priceVariant?: string;
  attribution?: CheckoutAttribution;
}

export const POST: RequestHandler = async ({ request, url }) => {
  // SvelteKit's `error()` throws are "expected" errors: the framework's
  // handleError hook (and so the server logs) never sees them. That made
  // every failure below invisible in Render's logs — add our own trace at
  // each one so a silent checkout drop-off is diagnosable after the fact.
  let user;
  try {
    user = await requireUser(request);
  } catch (e) {
    console.error('[checkout] rejected: no valid session', e instanceof Error ? e.message : e);
    throw e;
  }
  if (!user.email) {
    console.error('[checkout] rejected: user has no email on file', { userId: user.id });
    throw error(400, 'Account email required for checkout — please verify your email.');
  }
  // A second checkout would start a second subscription and bill twice.
  // Premium (paid, mid-trial, or cancelled but still paid up) manages its
  // plan in the Lemon Squeezy portal instead.
  if (await getEffectiveTier(user.id) === 'premium') {
    console.error('[checkout] rejected: already Premium', { userId: user.id });
    throw error(409, 'You already have Premium. Manage your plan from your Account page.');
  }

  let body: ReqBody;
  try { body = await request.json(); }
  catch (e) {
    console.error('[checkout] rejected: invalid JSON body', { userId: user.id }, e);
    throw error(400, 'Invalid JSON');
  }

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
    console.error('[checkout] rejected: no Lemon Squeezy variant id configured', {
      userId: user.id,
      priceBucket,
      hasControlYearly: !!env.LEMONSQUEEZY_YEARLY_VARIANT_ID,
      hasControlMonthly: !!env.LEMONSQUEEZY_MONTHLY_VARIANT_ID,
    });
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
      attribution: sanitizeAttribution(body.attribution),
    });
    return json({ url: checkoutUrl });
  } catch (e: any) {
    console.error('[checkout] Lemon Squeezy call failed:', { userId: user.id, variantId }, e?.message ?? e);
    throw error(502, 'Could not create checkout session — please try again.');
  }
};
