// Pure variant -> Lemon Squeezy variant-id resolution for the pricing A/B
// test (see $lib/experiments/pricing.ts for the client-side bucketing).
// Kept separate from the checkout route so the fallback logic is
// unit-testable without mocking SvelteKit's $env module.

export type PricingBucket = 'control' | 'high';
export type BillingCadence = 'monthly' | 'yearly';

export interface VariantIdsByBucket {
  control: { monthly?: string; yearly?: string };
  high: { monthly?: string; yearly?: string };
}

/** Narrow an untrusted client value to a known bucket — anything else is control. */
export function asPricingBucket(v: unknown): PricingBucket {
  return v === 'high' ? 'high' : 'control';
}

/**
 * Resolve which Lemon Squeezy variant ID to check out with. Falls back to
 * the control variant whenever the requested bucket's ID isn't configured
 * for this cadence, so an incomplete experiment rollout (e.g. only the
 * monthly 'high' variant exists in Lemon Squeezy so far) degrades to
 * control instead of breaking checkout.
 */
export function resolveVariantId(
  ids: VariantIdsByBucket,
  bucket: PricingBucket,
  cadence: BillingCadence,
): string | undefined {
  return ids[bucket][cadence] ?? ids.control[cadence];
}
