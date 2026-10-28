import { describe, expect, it, vi } from 'vitest';

vi.mock('$env/static/public', () => ({ PUBLIC_SUPABASE_URL: 'http://localhost' }));
vi.mock('$env/static/private', () => ({ SUPABASE_SERVICE_ROLE_KEY: 'test' }));

const { billingRowFromWebhook, revenueAnalyticsEvent } = await import('./billing');

function webhook(event_name: string, type: string, id: string, attributes: Record<string, unknown>) {
  return { meta: { event_name, custom_data: { user_id: 'u1' } }, data: { type, id, attributes } };
}

const invoice = (over: Record<string, unknown> = {}) => ({
  subscription_id: 77, billing_reason: 'initial', total: 299, currency: 'GBP', status: 'paid',
  created_at: '2026-10-12T10:00:00.000000Z', test_mode: false, user_email: 'buyer@example.com', ...over,
});

describe('billingRowFromWebhook', () => {
  it('copies validated checkout attribution onto the billing row', () => {
    const event: any = webhook('subscription_payment_success', 'subscription-invoices', '501', invoice());
    event.meta.custom_data = { user_id: 'u1', aff: 'creator-one', utm_source: 'youtube', email: 'nope@example.com' };
    expect(billingRowFromWebhook(event, 'u1')).toMatchObject({ affiliate_code: 'creator-one', utm_source: 'youtube' });
    expect(JSON.stringify(billingRowFromWebhook(event, 'u1'))).not.toContain('example.com');
  });

  it('records a paid invoice with only ids, amount and reason — no email or payload', () => {
    const row = billingRowFromWebhook(webhook('subscription_payment_success', 'subscription-invoices', '501', invoice()), 'u1');
    expect(row).toEqual({
      provider_key: 'subscription_payment_success:subscription-invoices:501',
      user_id: 'u1',
      kind: 'payment',
      subscription_id: '77',
      billing_reason: 'initial',
      amount_cents: 299,
      currency: 'GBP',
      test_mode: false,
      occurred_at: '2026-10-12T10:00:00.000000Z',
      affiliate_code: null,
      utm_source: null,
      utm_medium: null,
      utm_campaign: null,
      utm_term: null,
      utm_content: null,
    });
    expect(JSON.stringify(row)).not.toContain('example.com');
  });

  it('gives a repeated delivery of the same invoice the same key, so it is stored once', () => {
    const a = billingRowFromWebhook(webhook('subscription_payment_success', 'subscription-invoices', '501', invoice()), 'u1');
    const b = billingRowFromWebhook(webhook('subscription_payment_success', 'subscription-invoices', '501', invoice()), 'u1');
    const renewal = billingRowFromWebhook(webhook('subscription_payment_success', 'subscription-invoices', '502', invoice({ billing_reason: 'renewal' })), 'u1');
    expect(a!.provider_key).toBe(b!.provider_key);
    expect(renewal!.provider_key).not.toBe(a!.provider_key);
  });

  it('tells trials from immediately paid subscriptions, and keeps test mode', () => {
    const trial = billingRowFromWebhook(webhook('subscription_created', 'subscriptions', '77', { status: 'on_trial', created_at: '2026-10-12T10:00:00Z', test_mode: true }), 'u1');
    expect(trial).toMatchObject({ kind: 'trial_started', subscription_id: '77', amount_cents: null, test_mode: true });
    const active = billingRowFromWebhook(webhook('subscription_created', 'subscriptions', '78', { status: 'active', created_at: '2026-10-12T10:00:00Z' }), 'u1');
    expect(active?.kind).toBe('subscription_started');
  });

  it('records refunds and failures, and ignores state-only events', () => {
    expect(billingRowFromWebhook(webhook('subscription_payment_refunded', 'subscription-invoices', '501', invoice({ refunded_amount: 299, updated_at: '2026-10-13T00:00:00Z' })), 'u1'))
      .toMatchObject({ kind: 'refund', amount_cents: 299, occurred_at: '2026-10-13T00:00:00Z' });
    expect(billingRowFromWebhook(webhook('subscription_payment_failed', 'subscription-invoices', '503', invoice()), 'u1')?.kind).toBe('payment_failed');
    expect(billingRowFromWebhook(webhook('subscription_updated', 'subscriptions', '77', { status: 'active' }), 'u1')).toBeNull();
    // A payment event whose data isn't an invoice is not a payment.
    expect(billingRowFromWebhook(webhook('subscription_payment_success', 'subscriptions', '77', {}), 'u1')).toBeNull();
  });
});

describe('revenueAnalyticsEvent', () => {
  const pay = (amount: number, test_mode = false) =>
    billingRowFromWebhook(webhook('subscription_payment_success', 'subscription-invoices', '9', invoice({ total: amount, test_mode })), 'u1');

  it('separates a first real payment from a renewal', () => {
    expect(revenueAnalyticsEvent(pay(299), 'inserted', true)).toBe('first_payment');
    expect(revenueAnalyticsEvent(pay(299), 'inserted', false)).toBe('recurring_payment');
  });

  it('emits nothing for a duplicate delivery, a test payment, or a £0 trial invoice', () => {
    expect(revenueAnalyticsEvent(pay(299), 'duplicate', true)).toBeNull();
    expect(revenueAnalyticsEvent(pay(299, true), 'inserted', true)).toBeNull();
    expect(revenueAnalyticsEvent(pay(0), 'inserted', true)).toBeNull();
    expect(revenueAnalyticsEvent(pay(299), 'failed', true)).toBeNull();
  });
});
