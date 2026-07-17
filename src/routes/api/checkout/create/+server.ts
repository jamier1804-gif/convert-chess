// POST /api/checkout/create — returns a Lemon Squeezy hosted checkout URL
// for the signed-in user, for either the monthly or yearly Premium variant.
// The client then redirects window.location to the returned URL.

import { json, error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { requireUser } from '$lib/server/auth';
import { createCheckout } from '$lib/server/lemonsqueezy';
import type { RequestHandler } from './$types';

interface ReqBody {
  variant: 'monthly' | 'yearly';
}

export const POST: RequestHandler = async ({ request, url }) => {
  const user = await requireUser(request);
  if (!user.email) {
    throw error(400, 'Account email required for checkout — please verify your email.');
  }

  let body: ReqBody;
  try { body = await request.json(); }
  catch { throw error(400, 'Invalid JSON'); }

  const variantId = body.variant === 'yearly'
    ? env.LEMONSQUEEZY_YEARLY_VARIANT_ID
    : env.LEMONSQUEEZY_MONTHLY_VARIANT_ID;
  if (!variantId) {
    throw error(500, 'Checkout not configured — Lemon Squeezy variant IDs missing.');
  }

  // Redirect users back to /account after a successful checkout. The webhook
  // updates their tier independently — this is just for UX.
  const successUrl = `${url.origin}/profile?welcome=premium`;

  try {
    const checkoutUrl = await createCheckout({
      userId:     user.id,
      userEmail:  user.email,
      variantId,
      successUrl,
    });
    return json({ url: checkoutUrl });
  } catch (e: any) {
    console.error('[checkout] LS error:', e?.message ?? e);
    throw error(502, 'Could not create checkout session — please try again.');
  }
};
