import { describe, expect, it } from 'vitest';
import { billingConversion, isRecentSignup, type BillingConversionRow } from './ga4ConversionRules';

const row = (overrides: Partial<BillingConversionRow> = {}): BillingConversionRow => ({
  provider_key: 'subscription_payment_success:subscription-invoices:501',
  kind: 'payment',
  amount_cents: 499,
  currency: 'gbp',
  test_mode: false,
  ...overrides,
});

describe('GA4 billing conversion rules', () => {
  it('maps a real paid invoice to a GA4 purchase with stable deduplication ID and currency', () => {
    expect(billingConversion(row())).toEqual({
      name: 'purchase',
      event_key: 'subscription_payment_success:subscription-invoices:501',
      transaction_id: 'subscription_payment_success:subscription-invoices:501',
      value: 4.99,
      currency: 'GBP',
    });
  });

  it('maps a verified trial without falsely claiming revenue', () => {
    expect(billingConversion(row({
      kind: 'trial_started',
      provider_key: 'subscription_created:subscriptions:77',
      amount_cents: null,
      currency: null,
    }))).toEqual({ name: 'start_trial', event_key: 'subscription_created:subscriptions:77' });
  });

  it('rejects test-mode, zero-price, non-payment and malformed money events', () => {
    expect(billingConversion(row({ test_mode: true }))).toBeNull();
    expect(billingConversion(row({ kind: 'trial_started', test_mode: true }))).toBeNull();
    expect(billingConversion(row({ amount_cents: 0 }))).toBeNull();
    expect(billingConversion(row({ kind: 'subscription_started' }))).toBeNull();
    expect(billingConversion(row({ currency: 'not-a-currency' }))).toBeNull();
    expect(billingConversion(row({ amount_cents: Number.NaN }))).toBeNull();
    expect(billingConversion(row({ provider_key: '' }))).toBeNull();
  });
});

describe('GA4 signup conversion eligibility', () => {
  const now = Date.parse('2026-10-13T20:00:00Z');
  it('allows only fresh account creation (not repeat logins)', () => {
    expect(isRecentSignup(new Date(now - 80_000).toISOString(), now)).toBe(true);
    expect(isRecentSignup(new Date(now - 10 * 60_000).toISOString(), now)).toBe(false);
    expect(isRecentSignup(new Date(now + 2 * 60_000).toISOString(), now)).toBe(false);
    expect(isRecentSignup(undefined, now)).toBe(false);
    expect(isRecentSignup('oops', now)).toBe(false);
  });
});
