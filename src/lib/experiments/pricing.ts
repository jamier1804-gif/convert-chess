// Pricing display plus the legacy deterministic A/B harness. Both buckets
// intentionally carry today's live prices, so the storefront stays aligned
// with Lemon Squeezy even if an old experiment flag is still set.
//
// Yearly only (£29), with a 7-day trial. Monthly was retired 2026-11-07: the
// monthly variant id stays in the environment only so existing monthly
// subscribers are still recognised. The trial is configured on the Lemon
// Squeezy variant, and the amounts here are copy only, not what gets charged:
// they must match the variant in LEMONSQUEEZY_YEARLY_VARIANT_ID.

/** Days after the first payment in which a subscriber can ask for a full refund. */
export const GUARANTEE_DAYS = 14;

export type PricingVariant = 'control' | 'high';

export interface PlanPrice { amount: string; value: number }

export const PRICE_DISPLAY: Record<PricingVariant, {
  yearly: PlanPrice & { effective: string };
}> = {
  control: {
    yearly: { amount: '£29', value: 29, effective: 'About £2.42 a month, billed yearly' },
  },
  // Kept aligned with the base prices so a stale experiment flag can never
  // display a different amount. Use a fresh bucket name for the next test.
  high: {
    yearly: { amount: '£29', value: 29, effective: 'About £2.42 a month, billed yearly' },
  },
};

/** "£29 a year". */
export function priceSummary(variant: PricingVariant): string {
  const price = PRICE_DISPLAY[variant];
  return `${price.yearly.amount} a year`;
}

/** The short price for buttons and tags: "£29 a year". */
export function priceFrom(variant: PricingVariant): string {
  return `${PRICE_DISPLAY[variant].yearly.amount} a year`;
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
  return 'control';
}
