// Pricing display plus the legacy deterministic A/B harness. Both buckets
// intentionally carry today's live base price, so the storefront stays
// aligned with Lemon Squeezy even if an old experiment flag is still set.
//
// Yearly is the only plan on sale (since 2026-10-27). The monthly variant
// stays active in Lemon Squeezy for an existing subscriber, so the webhook
// still recognises it, but nothing offers or sells it any more.
//
// To run a future pricing test:
//   1. Create matching yearly variants at the new price in the
//      Lemon Squeezy dashboard.
//   2. Set LEMONSQUEEZY_YEARLY_VARIANT_ID_HIGH in
//      Render to those variant IDs (see routes/api/checkout/create).
//   3. Update PRICE_DISPLAY.high below to the prices actually configured on
//      those variants — this is copy only, not what gets charged, so a
//      mismatch here is a real trust problem, not just a typo.
//   4. Set PUBLIC_PRICING_EXPERIMENT_ENABLED=1.
// Until step 4, resolveVariantId's fallback (see $lib/server/pricingVariant)
// means checkout would work fine even if someone set 1-3 early — but
// bucketing stays 'control' for everyone, so nothing changes for real
// visitors until it's deliberately turned on.

import { browser } from '$app/environment';
import { env } from '$env/dynamic/public';
import { anonymousId } from '$lib/analytics';
import { getAnalyticsConsent } from '$lib/consent';

export type PricingVariant = 'control' | 'high';

const ENABLED = env.PUBLIC_PRICING_EXPERIMENT_ENABLED === '1';

export const PRICE_DISPLAY: Record<PricingVariant, {
  yearly: { amount: string; effective: string };
}> = {
  control: {
    yearly: { amount: '£29', effective: 'About £2.42/month, billed annually' },
  },
  // Kept aligned with the base price so a stale experiment flag can never
  // display or charge a different amount. Use a fresh bucket name and
  // matching Lemon Squeezy variants for the next pricing experiment.
  high: {
    yearly: { amount: '£29', effective: 'About £2.42/month, billed annually' },
  },
};

export function priceSummary(variant: PricingVariant): string {
  return `${PRICE_DISPLAY[variant].yearly.amount}/year`;
}

function hashToUnit(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) h = (h * 31 + input.charCodeAt(i)) >>> 0;
  return h / 0xffffffff;
}

/** Pure ~50/50 split, exported for testing without mocking localStorage/env. */
export function bucketFor(anonId: string): PricingVariant {
  return hashToUnit(anonId) < 0.5 ? 'control' : 'high';
}

/**
 * Deterministic per-visitor bucket. Derived from the same stable
 * anonymous_id analytics.ts persists to localStorage (not re-rolled on
 * each call), so a visitor sees the same price across reloads and visits.
 */
export function pricingVariant(): PricingVariant {
  if (!browser || !ENABLED) return 'control';
  if (getAnalyticsConsent() !== 'accepted') return 'control';
  return bucketFor(anonymousId());
}
