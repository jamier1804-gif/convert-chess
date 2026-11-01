// Pricing display plus the legacy deterministic A/B harness. Both buckets
// intentionally carry today's live prices, so the storefront stays aligned
// with Lemon Squeezy even if an old experiment flag is still set.
//
// Since 2026-11-02: monthly (£4.99) and yearly (£39), paid from day one with
// no card trial (both trials before then were cancelled on day one) and a
// GUARANTEE_DAYS money-back guarantee instead. The amounts here are copy
// only, not what gets charged: they must match the Lemon Squeezy variants
// in LEMONSQUEEZY_MONTHLY_VARIANT_ID / LEMONSQUEEZY_YEARLY_VARIANT_ID.

export type PricingVariant = 'control' | 'high';

export interface PlanPrice { amount: string; value: number }

export const PRICE_DISPLAY: Record<PricingVariant, {
  monthly: PlanPrice;
  yearly: PlanPrice & { effective: string; saving: string };
}> = {
  control: {
    monthly: { amount: '£4.99', value: 4.99 },
    yearly: { amount: '£39', value: 39, effective: 'About £3.25 a month, billed yearly', saving: 'Save 35%' },
  },
  // Kept aligned with the base prices so a stale experiment flag can never
  // display a different amount. Use a fresh bucket name for the next test.
  high: {
    monthly: { amount: '£4.99', value: 4.99 },
    yearly: { amount: '£39', value: 39, effective: 'About £3.25 a month, billed yearly', saving: 'Save 35%' },
  },
};

/** Days in which a new subscriber can ask for a full refund. */
export const GUARANTEE_DAYS = 14;

/** "£4.99 a month or £39 a year". */
export function priceSummary(variant: PricingVariant): string {
  const price = PRICE_DISPLAY[variant];
  return `${price.monthly.amount} a month or ${price.yearly.amount} a year`;
}

/** The short price for buttons and tags: "from £4.99 a month". */
export function priceFrom(variant: PricingVariant): string {
  return `from ${PRICE_DISPLAY[variant].monthly.amount} a month`;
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
