// Pure GA4 conversion rules. Billing rows are produced only by the verified
// Lemon Squeezy webhook; never infer a purchase from a button click/redirect.
// This module contains no Google tag, browser storage or user identifiers.
export interface BillingConversionRow {
  provider_key: string;
  kind: string;
  amount_cents: number | null;
  currency: string | null;
  test_mode: boolean;
}

export type GA4BillingConversion =
  | { name: 'start_trial'; event_key: string }
  | { name: 'purchase'; event_key: string; transaction_id: string; value: number; currency: string };

export function isRecentSignup(createdAt: string | null | undefined, now = Date.now()): boolean {
  if (!createdAt) return false;
  const elapsed = now - Date.parse(createdAt);
  // Enough for a normal OAuth redirect, without counting an old login as a signup.
  return Number.isFinite(elapsed) && elapsed >= -60_000 && elapsed <= 5 * 60_000;
}

/** Returns only validated real-world conversions; no test/check-out-only events. */
export function billingConversion(row: BillingConversionRow): GA4BillingConversion | null {
  if (row.test_mode || !row.provider_key || row.provider_key.length > 200) return null;
  const event_key = row.provider_key;

  if (row.kind === 'trial_started') return { name: 'start_trial', event_key };
  if (row.kind !== 'payment') return null;
  if (!Number.isSafeInteger(row.amount_cents) || (row.amount_cents ?? 0) <= 0) return null;
  if (!row.currency || !/^[A-Z]{3}$/i.test(row.currency)) return null;
  return {
    name: 'purchase',
    event_key,
    transaction_id: event_key,
    value: row.amount_cents! / 100,
    currency: row.currency.toUpperCase(),
  };
}
