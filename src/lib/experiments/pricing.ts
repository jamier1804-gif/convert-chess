// Pricing A/B test harness — deterministic per-visitor bucketing plus the
// display copy for each bucket. OFF by default (always 'control') until
// PUBLIC_PRICING_EXPERIMENT_ENABLED=1 is set, so this file ships inert.
//
// To actually run the "higher price" test:
//   1. Create matching monthly/yearly variants at the new price in the
//      Lemon Squeezy dashboard.
//   2. Set LEMONSQUEEZY_MONTHLY_VARIANT_ID_HIGH / _YEARLY_..._HIGH in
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

export type PricingVariant = 'control' | 'high';

const ENABLED = env.PUBLIC_PRICING_EXPERIMENT_ENABLED === '1';

export const PRICE_DISPLAY: Record<PricingVariant, {
  monthly: { amount: string };
  yearly: { amount: string; effective: string };
}> = {
  control: {
    monthly: { amount: '£2.99' },
    yearly: { amount: '£29', effective: '£2.42/month, billed annually' },
  },
  // Placeholder — see step 3 above before enabling.
  high: {
    monthly: { amount: '£4.99' },
    yearly: { amount: '£39', effective: '£3.25/month, billed annually' },
  },
};

function pounds(amount: string): number {
  return Number(amount.replace(/[^0-9.]/g, ''));
}

export function yearlySavingsPercent(variant: PricingVariant): number {
  const plan = PRICE_DISPLAY[variant];
  const monthlyYear = pounds(plan.monthly.amount) * 12;
  const yearly = pounds(plan.yearly.amount);
  if (!monthlyYear || !yearly) return 0;
  return Math.round((1 - yearly / monthlyYear) * 100);
}

export function priceSummary(variant: PricingVariant): string {
  const plan = PRICE_DISPLAY[variant];
  return `${plan.monthly.amount}/month or ${plan.yearly.amount}/year`;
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
  return bucketFor(anonymousId());
}
