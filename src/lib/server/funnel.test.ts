import { describe, expect, it } from 'vitest';
import {
  CONSENT_GATE_AT,
  REPORTING_BASELINE_AT,
  adminVisitorIds,
  attributionOf,
  buildJourney,
  isNewAccount,
  normalizeSource,
  reportingStart,
  summarizeAccounts,
  summarizeBilling,
  type BillingReportRow,
  type FunnelEventRow,
} from './funnel';

const START = Date.parse('2026-10-01T00:00:00Z');
let n = 0;
function ev(anonymous_id: string, event: string, day: number, extra: Partial<FunnelEventRow> = {}): FunnelEventRow {
  n++;
  return {
    anonymous_id,
    user_id: null,
    event,
    created_at: new Date(START + day * 86_400_000 + n).toISOString(),
    path: '/',
    acquisition: null,
    props: {},
    ...extra,
  };
}
const land = (id: string, day: number, path: string, utm: Record<string, string> = {}, extra: Partial<FunnelEventRow> = {}) =>
  ev(id, 'landing_page_view', day, { path, props: { landing_path: path, utm, referrer_host: null }, ...extra });

function stepCounts(journey: ReturnType<typeof buildJourney>) {
  return Object.fromEntries(journey.steps.map((s) => [s.key, s.count]));
}

describe('isNewAccount', () => {
  const now = Date.parse('2026-10-12T12:00:00Z');
  it('only counts accounts created in the last day', () => {
    expect(isNewAccount('2026-10-12T11:59:00Z', now)).toBe(true);
    expect(isNewAccount('2026-10-10T12:00:00Z', now)).toBe(false);
    expect(isNewAccount(null, now)).toBe(false);
  });
});

describe('attributionOf', () => {
  it('uses the landing URL’s utm tags, then the referrer, then direct', () => {
    expect(attributionOf(land('a', 1, '/safe-or-blunder', { source: 'Reddit', medium: 'paid', campaign: 'oct' })))
      .toEqual({ source: 'reddit', medium: 'paid', campaign: 'oct' });
    expect(attributionOf(ev('b', 'landing_page_view', 1, { props: { utm: {}, referrer_host: 'www.reddit.com' } })))
      .toMatchObject({ source: 'reddit', medium: 'referral' });
    expect(attributionOf(land('c', 1, '/'))).toMatchObject({ source: '(direct)' });
  });

  it('treats our own domains and sign-in / checkout returns as direct', () => {
    for (const host of ['convertchess.onrender.com', 'accounts.google.com', 'abc.supabase.co', 'convertchess.lemonsqueezy.com']) {
      expect(attributionOf(ev('e', 'landing_page_view', 1, { props: { utm: {}, referrer_host: host } })).source).toBe('(direct)');
    }
  });

  it('names every Reddit website and app "reddit", keeping paid apart from organic', () => {
    const referral = (host: string) => attributionOf(ev('r', 'landing_page_view', 1, { props: { utm: {}, referrer_host: host } }));
    for (const host of ['www.reddit.com', 'reddit.com', 'old.reddit.com', 'out.reddit.com', 'm.reddit.com', 'redd.it', 'com.reddit.frontpage']) {
      expect(referral(host)).toEqual({ source: 'reddit', medium: 'referral', campaign: '(none)' });
    }
    expect(attributionOf(land('p', 1, '/safe-or-blunder', { source: 'reddit.com', medium: 'paid', campaign: 'c1' })))
      .toEqual({ source: 'reddit', medium: 'paid', campaign: 'c1' });
    // Older rows: referrer only in first-touch acquisition, incl. the Android app's.
    expect(attributionOf(ev('o', 'home_viewed', 1, { acquisition: { referrer: 'android-app://com.reddit.frontpage/' } })))
      .toMatchObject({ source: 'reddit', medium: 'referral' });
    expect(attributionOf(ev('g', 'landing_page_view', 1, { props: { utm: {}, referrer_host: 'www.google.com' } })).source).toBe('google.com');
  });

  it('does not merge look-alike domains into reddit', () => {
    expect(normalizeSource('notreddit.com')).toBe('notreddit.com');
    expect(normalizeSource('reddit.com.evil.example')).toBe('reddit.com.evil.example');
    expect(normalizeSource('Reddit')).toBe('reddit');
  });

  it('falls back to first-touch acquisition for older data without a landing event', () => {
    expect(attributionOf(ev('d', 'home_viewed', 1, { acquisition: { source: 'reddit', campaign: 'launch' } })))
      .toMatchObject({ source: 'reddit', campaign: 'launch' });
  });
});

describe('buildJourney', () => {
  it('counts a cohort that enters on any page and follows each visitor forward', () => {
    const events = [
      land('a', 1, '/safe-or-blunder', { source: 'reddit', medium: 'paid', campaign: 'oct' }),
      ev('a', 'activation_started', 1),
      ev('a', 'activation_completed', 1),
      ev('a', 'premium_offer_clicked', 1),
      ev('a', 'sign_up', 2, { user_id: 'ua' }),
      ev('a', 'pricing_viewed', 2, { user_id: 'ua' }),
      ev('a', 'checkout_created', 2, { user_id: 'ua' }),
      land('b', 3, '/courses/basic-checkmates'),
      ev('b', 'activation_started', 3),
      land('c', 4, '/'),
    ];
    const billing: BillingReportRow[] = [
      { user_id: 'ua', kind: 'trial_started', amount_cents: null, currency: null, occurred_at: new Date(START + 2.5 * 86_400_000).toISOString(), test_mode: false },
      { user_id: 'ua', kind: 'payment', amount_cents: 299, currency: 'GBP', occurred_at: new Date(START + 9 * 86_400_000).toISOString(), test_mode: false },
    ];
    const journey = buildJourney(events, billing, { start: START });
    expect(journey.cohort).toBe(3);
    expect(stepCounts(journey)).toEqual({ landed: 3, started: 2, completed: 1, offer: 1, account: 1, pricing: 1, checkout: 1, trial: 1, paying: 1 });
    const started = journey.steps.find((s) => s.key === 'started')!;
    expect(started.pctOfCohort).toBe(67);
    expect(journey.steps.find((s) => s.key === 'completed')!.pctOfPrev).toBe(50);
  });

  it('never lets a step exceed 100% of the previous one', () => {
    // b viewed pricing without ever starting a lesson; the old totals-based
    // funnel would have shown pricing at 200% of "started".
    const events = [land('a', 1, '/'), ev('a', 'activation_started', 1), land('b', 1, '/'), ev('b', 'pricing_viewed', 1), land('c', 1, '/'), ev('c', 'pricing_viewed', 1)];
    const journey = buildJourney(events, [], { start: START });
    for (const step of journey.steps) expect(step.pctOfPrev ?? 0).toBeLessThanOrEqual(100);
  });

  it('ignores what a visitor did before they landed in the window', () => {
    const events = [ev('a', 'pricing_viewed', -5), land('a', 2, '/')];
    expect(stepCounts(buildJourney(events, [], { start: START })).pricing).toBe(0);
  });

  it('does not count a returning sign-in as a new account', () => {
    const events = [land('a', 1, '/'), ev('a', 'authentication_completed', 1, { user_id: 'ua', props: { is_likely_new_account: false } })];
    expect(stepCounts(buildJourney(events, [], { start: START })).account).toBe(0);
  });

  it('counts paying only for a first real payment, not a renewal or a test charge', () => {
    const events = [land('a', 1, '/', {}, { user_id: 'ua' }), land('b', 1, '/', {}, { user_id: 'ub' })];
    const billing: BillingReportRow[] = [
      // ua first paid before this visit: a renewal now isn't a new customer
      { user_id: 'ua', kind: 'payment', amount_cents: 299, currency: 'GBP', occurred_at: new Date(START - 40 * 86_400_000).toISOString(), test_mode: false },
      { user_id: 'ua', kind: 'payment', amount_cents: 299, currency: 'GBP', occurred_at: new Date(START + 2 * 86_400_000).toISOString(), test_mode: false },
      { user_id: 'ub', kind: 'payment', amount_cents: 299, currency: 'GBP', occurred_at: new Date(START + 2 * 86_400_000).toISOString(), test_mode: true },
    ];
    expect(stepCounts(buildJourney(events, billing, { start: START })).paying).toBe(0);
  });

  it('filters to one traffic source and breaks results down by campaign', () => {
    const events = [
      land('a', 1, '/', { source: 'reddit', campaign: 'oct' }),
      ev('a', 'sign_up', 1, { user_id: 'ua' }),
      land('b', 1, '/', { source: 'reddit', campaign: 'nov' }),
      land('c', 1, '/'),
    ];
    const reddit = buildJourney(events, [], { start: START, source: 'reddit' });
    expect(reddit.cohort).toBe(2);
    const all = buildJourney(events, [], { start: START });
    expect(all.sources.find((s) => s.campaign === 'oct')).toMatchObject({ source: 'reddit', landed: 1, accounts: 1 });
  });

  it('filters Reddit by medium, so the paid campaign is measured on its own', () => {
    const events = [
      land('paid1', 1, '/safe-or-blunder', { source: 'reddit', medium: 'paid', campaign: 'c1' }),
      land('paid2', 1, '/safe-or-blunder', { source: 'Reddit', medium: 'paid', campaign: 'c1' }),
      ev('organic', 'landing_page_view', 1, { props: { utm: {}, referrer_host: 'www.reddit.com' } }),
      ev('app', 'landing_page_view', 1, { props: { utm: {}, referrer_host: 'com.reddit.frontpage' } }),
    ];
    expect(buildJourney(events, [], { start: START, source: 'reddit' }).cohort).toBe(4);
    expect(buildJourney(events, [], { start: START, source: 'www.reddit.com' }).cohort).toBe(4);
    expect(buildJourney(events, [], { start: START, source: 'reddit', medium: 'paid' }).cohort).toBe(2);
    expect(buildJourney(events, [], { start: START, source: 'reddit', medium: 'referral' }).cohort).toBe(2);
    const sources = buildJourney(events, [], { start: START }).sources;
    expect(sources).toHaveLength(2);
    expect(sources.find((r) => r.medium === 'paid')).toMatchObject({ source: 'reddit', campaign: 'c1', landed: 2 });
  });

  it('counts a single-event, zero-second visit like any other visitor', () => {
    const events = [land('bounce', 1, '/safe-or-blunder', { source: 'reddit', medium: 'paid' })];
    expect(buildJourney(events, [], { start: START }).cohort).toBe(1);
  });

  it('leaves out every event of an excluded (admin) browser', () => {
    const events = [land('admin', 1, '/'), ev('admin', 'pricing_viewed', 1), land('visitor', 1, '/')];
    const journey = buildJourney(events, [], { start: START, excludeVisitors: new Set(['admin']) });
    expect(journey.cohort).toBe(1);
    expect(stepCounts(journey).pricing).toBe(0);
  });

  it('skips webhook rows that have no browser id', () => {
    const events = [ev('user:ua', 'first_payment', 1, { user_id: 'ua' })];
    expect(buildJourney(events, [], { start: START }).cohort).toBe(0);
  });
});

describe('summarizeAccounts', () => {
  it('separates new accounts from returning sign-ins', () => {
    const events = [
      ev('a', 'sign_up', 1, { user_id: 'new' }),
      ev('a', 'authentication_completed', 1, { user_id: 'new', props: { is_likely_new_account: false } }),
      ev('b', 'authentication_completed', 2, { user_id: 'old', props: { is_likely_new_account: false } }),
      ev('b', 'authentication_completed', 3, { user_id: 'old', props: { is_likely_new_account: false } }),
    ];
    expect(summarizeAccounts(events, START)).toEqual({ trackedSignUps: 1, returningSignIns: 1 });
  });

  it('leaves admin accounts out', () => {
    const events = [ev('b', 'authentication_completed', 2, { user_id: 'admin', props: { is_likely_new_account: false } })];
    expect(summarizeAccounts(events, START, new Set(['admin']))).toEqual({ trackedSignUps: 0, returningSignIns: 0 });
  });
});

describe('summarizeBilling', () => {
  const at = (day: number) => new Date(START + day * 86_400_000).toISOString();
  const rows: BillingReportRow[] = [
    { user_id: 'old', kind: 'payment', amount_cents: 299, currency: 'GBP', occurred_at: at(-30), test_mode: false },
    { user_id: 'old', kind: 'payment', amount_cents: 299, currency: 'GBP', occurred_at: at(2), test_mode: false },
    { user_id: 'new', kind: 'trial_started', amount_cents: null, currency: null, occurred_at: at(1), test_mode: false },
    { user_id: 'new', kind: 'payment', amount_cents: 0, currency: 'GBP', occurred_at: at(1), test_mode: false },
    { user_id: 'new', kind: 'payment', amount_cents: 2900, currency: 'GBP', occurred_at: at(8), test_mode: false },
    { user_id: 'tester', kind: 'payment', amount_cents: 299, currency: 'GBP', occurred_at: at(3), test_mode: true },
    { user_id: 'new', kind: 'refund', amount_cents: 2900, currency: 'GBP', occurred_at: at(9), test_mode: false },
  ];

  it('counts first real payments as new customers and the rest as renewals', () => {
    expect(summarizeBilling(rows, START)).toEqual({
      newPayingCustomers: 1, newCustomerRevenue: { GBP: 2900 },
      recurringPayments: 1, recurringRevenue: { GBP: 299 },
      trialsStarted: 1, refunds: 1, refundedAmount: { GBP: 2900 }, failedPayments: 0,
      sources: [
        { source: '(direct)', medium: '(none)', campaign: '(none)', trials: 1, newCustomers: 1, revenue: { GBP: 2900 } },
      ],
    });
  });

  it('leaves test-mode payments out unless asked', () => {
    expect(summarizeBilling(rows, START, true).newPayingCustomers).toBe(2);
  });
});

describe('reportingStart', () => {
  it('starts at the reporting baseline (12 Oct 2026, 01:00 BST) by default', () => {
    expect(new Date(REPORTING_BASELINE_AT).toISOString()).toBe('2026-10-12T00:00:00.000Z');
    expect(reportingStart(Date.parse('2026-09-12T00:00:00Z'))).toEqual({ start: REPORTING_BASELINE_AT, clippedTo: 'baseline' });
    const later = Date.parse('2026-11-01T00:00:00Z');
    expect(reportingStart(later)).toEqual({ start: later, clippedTo: null });
  });

  it('never reaches back past the consent gate, even when older data is asked for', () => {
    expect(reportingStart(Date.parse('2026-09-12T00:00:00Z'), true)).toEqual({ start: CONSENT_GATE_AT, clippedTo: 'consent_gate' });
    // The 2026-09-21 crawler burst was before the gate, so it is never counted.
    expect(Date.parse('2026-09-21T23:59:59Z')).toBeLessThan(CONSENT_GATE_AT);
    const withinLegacy = Date.parse('2026-10-01T00:00:00Z');
    expect(reportingStart(withinLegacy, true)).toEqual({ start: withinLegacy, clippedTo: null });
  });
});

describe('adminVisitorIds', () => {
  it('flags browsers signed in as an admin or that opened an admin page', () => {
    const ids = adminVisitorIds([
      { anonymous_id: 'a', user_id: 'admin-user', path: '/' },
      { anonymous_id: 'b', user_id: null, path: '/admin/funnel' },
      { anonymous_id: 'c', user_id: null, path: '/administrator-tips' },
      { anonymous_id: 'd', user_id: 'customer', path: '/pricing' },
    ], new Set(['admin-user']));
    expect([...ids].sort()).toEqual(['a', 'b']);
  });
});
