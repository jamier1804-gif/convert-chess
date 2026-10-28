// Billing records for financial reporting (supabase/20261012_funnel_billing_events.sql).
//
// The Lemon Squeezy webhook calls recordBillingEvent() for every verified
// delivery. Only the fields needed to report new paying customers,
// renewals, trials and refunds are kept — never emails, names, addresses or
// the raw payload. A delivery that arrives twice maps to the same
// provider_key and is stored once.

import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { sanitizeAttribution, type CheckoutAttribution } from '$lib/attribution';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export type BillingKind =
  | 'trial_started'
  | 'subscription_started'
  | 'payment'
  | 'refund'
  | 'payment_failed'
  | 'cancelled'
  | 'expired';

export interface BillingRow {
  provider_key: string;
  user_id: string;
  kind: BillingKind;
  subscription_id: string | null;
  billing_reason: string | null;
  amount_cents: number | null;
  currency: string | null;
  test_mode: boolean;
  occurred_at: string;
  affiliate_code: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_term: string | null;
  utm_content: string | null;
}

function asInt(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null;
}

function asText(v: unknown, max = 64): string | null {
  if (typeof v === 'number') return String(v);
  return typeof v === 'string' && v ? v.slice(0, max) : null;
}

/**
 * The billing row a verified webhook delivery describes, or null when it
 * isn't a billing event we report on (e.g. subscription_updated, which only
 * changes profile state).
 */
export function billingRowFromWebhook(event: any, userId: string, now = new Date()): BillingRow | null {
  const name: string = event?.meta?.event_name ?? '';
  const type: string = event?.data?.type ?? '';
  const id = asText(event?.data?.id);
  const a = event?.data?.attributes ?? {};
  const attribution: CheckoutAttribution = sanitizeAttribution(event?.meta?.custom_data);
  if (!id) return null;

  let kind: BillingKind | null = null;
  if (type === 'subscriptions') {
    if (name === 'subscription_created') kind = a.status === 'on_trial' ? 'trial_started' : 'subscription_started';
    else if (name === 'subscription_cancelled') kind = 'cancelled';
    else if (name === 'subscription_expired') kind = 'expired';
  } else if (type === 'subscription-invoices') {
    if (name === 'subscription_payment_success') kind = 'payment';
    else if (name === 'subscription_payment_refunded') kind = 'refund';
    else if (name === 'subscription_payment_failed') kind = 'payment_failed';
  }
  if (!kind) return null;

  const isMoney = kind === 'payment' || kind === 'refund' || kind === 'payment_failed';
  const occurred = typeof a.updated_at === 'string' && (kind === 'refund' || kind === 'cancelled' || kind === 'expired')
    ? a.updated_at
    : typeof a.created_at === 'string' ? a.created_at : now.toISOString();

  return {
    provider_key: `${name}:${type}:${id}`,
    user_id: userId,
    kind,
    subscription_id: type === 'subscriptions' ? id : asText(a.subscription_id),
    billing_reason: isMoney ? asText(a.billing_reason, 32) : null,
    amount_cents: kind === 'refund' ? asInt(a.refunded_amount) ?? asInt(a.total) : isMoney ? asInt(a.total) : null,
    currency: isMoney ? asText(a.currency, 8) : null,
    test_mode: a.test_mode === true,
    occurred_at: occurred,
    affiliate_code: attribution.aff ?? null,
    utm_source: attribution.utm_source ?? null,
    utm_medium: attribution.utm_medium ?? null,
    utm_campaign: attribution.utm_campaign ?? null,
    utm_term: attribution.utm_term ?? null,
    utm_content: attribution.utm_content ?? null,
  };
}

export type RecordResult = 'inserted' | 'duplicate' | 'skipped' | 'failed';

/** Stores the row once. 'duplicate' means this delivery was already recorded. */
export async function recordBillingEvent(row: BillingRow | null): Promise<RecordResult> {
  if (!row) return 'skipped';
  const { error } = await supabase.from('billing_events').insert(row);
  if (!error) return 'inserted';
  if (error.code === '23505') return 'duplicate';
  // Never fail the webhook over reporting: profile state is what grants access.
  console.error('[billing] record failed:', error.message);
  return 'failed';
}

/** Is this payment the user's first real (non-zero, non-test) one? */
export async function isFirstPaidPayment(row: BillingRow): Promise<boolean> {
  const { data, error } = await supabase
    .from('billing_events')
    .select('provider_key')
    .eq('user_id', row.user_id)
    .eq('kind', 'payment')
    .eq('test_mode', row.test_mode)
    .gt('amount_cents', 0)
    .order('occurred_at', { ascending: true })
    .limit(1);
  if (error) return false;
  return data?.[0]?.provider_key === row.provider_key;
}

/**
 * Which consent-gated analytics event (if any) a recorded billing row
 * should produce for the funnel. Duplicates and test-mode purchases produce
 * none, and a first real payment is told apart from a renewal.
 */
export function revenueAnalyticsEvent(row: BillingRow | null, result: RecordResult, isFirstPaid: boolean): string | null {
  if (!row || result !== 'inserted' || row.test_mode) return null;
  switch (row.kind) {
    case 'trial_started': return 'trial_started';
    case 'payment':
      if (!row.amount_cents || row.amount_cents <= 0) return null;
      return isFirstPaid ? 'first_payment' : 'recurring_payment';
    case 'refund': return 'payment_refunded';
    case 'payment_failed': return 'payment_failed';
    default: return null;
  }
}
