// Pure reporting logic for the admin funnel (/admin/funnel). The API route
// fetches rows; everything here is plain data in, numbers out, so it can be
// tested without a database.
//
// Two separate views:
//  * The visitor journey — consented analytics only. A cohort of visitors
//    who landed in the window, followed through each later stage. Stages
//    count only things the same visitor did after landing, and "% of
//    previous" is the share of people at the previous stage who also reached
//    this one, so it can never exceed 100%.
//  * Billing — authoritative Lemon Squeezy records for every customer,
//    whether or not they allowed analytics. Counts and amounts only.

export interface FunnelEventRow {
  anonymous_id: string;
  user_id: string | null;
  event: string;
  created_at: string;
  path: string | null;
  acquisition: Record<string, unknown> | null;
  props: Record<string, unknown> | null;
}

export interface BillingReportRow {
  user_id: string;
  kind: string;
  amount_cents: number | null;
  currency: string | null;
  occurred_at: string;
  test_mode: boolean;
}

/** Events the dashboard reads. */
export const FUNNEL_EVENT_NAMES = [
  'landing_page_view',
  'home_viewed',
  'activation_started',
  'activation_completed',
  'sign_up',
  'authentication_completed',
  'identity_stitched',
  'pricing_viewed',
  'checkout_created',
  'trial_started',
  'first_payment',
  'checkout_paid',
] as const;

const NEW_ACCOUNT_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Was this account created recently enough that its first analytics is its sign-up? */
export function isNewAccount(createdAt: string | null | undefined, now: number): boolean {
  if (!createdAt) return false;
  const created = Date.parse(createdAt);
  return Number.isFinite(created) && created <= now + 60_000 && now - created < NEW_ACCOUNT_WINDOW_MS;
}

// ── Attribution ───────────────────────────────────────────────────────────

export interface Attribution { source: string; medium: string; campaign: string }

const DIRECT: Attribution = { source: '(direct)', medium: '(none)', campaign: '(none)' };

// Our own domains and the sign-in / checkout round trips: a visitor coming
// back from these didn't arrive from anywhere new.
const INTERNAL_REFERRERS = ['convertchess.com', 'convertchess.onrender.com', 'accounts.google.com', 'supabase.co', 'lemonsqueezy.com'];

function isInternalReferrer(host: string): boolean {
  return INTERNAL_REFERRERS.some((d) => host === d || host.endsWith(`.${d}`));
}

function text(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v.trim().toLowerCase().slice(0, 128) : null;
}

function hostOf(url: unknown): string | null {
  if (typeof url !== 'string' || !url) return null;
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return null; }
}

/** Where a visitor's entry came from: this visit's utm tags, else its referrer, else direct. */
export function attributionOf(entry: FunnelEventRow): Attribution {
  const props = entry.props ?? {};
  const utm = (props.utm ?? null) as Record<string, unknown> | null;
  const acq = entry.event === 'landing_page_view' ? null : entry.acquisition;
  const tags = utm && Object.keys(utm).length ? utm : acq;
  const source = text(tags?.source);
  if (source) {
    return { source, medium: text(tags?.medium) ?? '(none)', campaign: text(tags?.campaign) ?? '(none)' };
  }
  const referrer = text(props.referrer_host) ?? hostOf(acq?.referrer);
  if (referrer && !isInternalReferrer(referrer)) return { source: referrer, medium: 'referral', campaign: '(none)' };
  return DIRECT;
}

// ── Visitor journey ───────────────────────────────────────────────────────

export interface FunnelStep {
  key: string;
  label: string;
  hint: string;
  count: number;
  pctOfCohort: number;
  pctOfPrev: number | null;
}

export interface SourceRow extends Attribution {
  landed: number;
  accounts: number;
  paying: number;
}

export interface Journey {
  cohort: number;
  steps: FunnelStep[];
  sources: SourceRow[];
}

const STAGES: { key: string; label: string; hint: string }[] = [
  { key: 'landed', label: 'Landed on the site', hint: 'Any page, first visit in the window' },
  { key: 'started', label: 'Started a lesson or run', hint: 'activation_started' },
  { key: 'completed', label: 'Finished a lesson or run', hint: 'activation_completed' },
  { key: 'account', label: 'Created an account', hint: 'New accounts only, not returning sign-ins' },
  { key: 'pricing', label: 'Viewed pricing', hint: 'pricing_viewed' },
  { key: 'checkout', label: 'Started checkout', hint: 'Checkout link created' },
  { key: 'trial', label: 'Started a free trial', hint: 'From billing records' },
  { key: 'paying', label: 'Became a paying customer', hint: 'First real payment, from billing records' },
];

function pct(part: number, whole: number): number {
  return whole ? Math.round((part / whole) * 100) : 0;
}

/** Each user's first real (non-test, non-zero) payment time. */
function firstPaidAt(billing: BillingReportRow[]): Map<string, number> {
  const first = new Map<string, number>();
  for (const row of billing) {
    if (row.test_mode || row.kind !== 'payment' || !row.amount_cents || row.amount_cents <= 0) continue;
    const at = Date.parse(row.occurred_at);
    const prev = first.get(row.user_id);
    if (prev === undefined || at < prev) first.set(row.user_id, at);
  }
  return first;
}

export function buildJourney(
  events: FunnelEventRow[],
  billing: BillingReportRow[],
  opts: { start: number; source?: string | null },
): Journey {
  const byVisitor = new Map<string, FunnelEventRow[]>();
  for (const e of events) {
    // Rows the webhook wrote for a buyer with no browser id aren't visitors.
    if (!e.anonymous_id || e.anonymous_id.startsWith('user:')) continue;
    const list = byVisitor.get(e.anonymous_id) ?? [];
    list.push(e);
    byVisitor.set(e.anonymous_id, list);
  }

  const paidAt = firstPaidAt(billing);
  const trialsByUser = new Map<string, number[]>();
  for (const row of billing) {
    if (row.test_mode || row.kind !== 'trial_started') continue;
    const list = trialsByUser.get(row.user_id) ?? [];
    list.push(Date.parse(row.occurred_at));
    trialsByUser.set(row.user_id, list);
  }

  const sets = new Map<string, Set<string>>(STAGES.map((s) => [s.key, new Set<string>()]));
  const sources = new Map<string, SourceRow>();
  const wantSource = opts.source ? opts.source.toLowerCase() : null;

  for (const [visitor, list] of byVisitor) {
    list.sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
    const inWindow = list.filter((e) => Date.parse(e.created_at) >= opts.start);
    // Entry: the first landing in the window. Data from before landing
    // events existed falls back to the visitor's first event in the window.
    const entry = inWindow.find((e) => e.event === 'landing_page_view') ?? inWindow[0];
    if (!entry) continue;
    const attribution = attributionOf(entry);
    if (wantSource && attribution.source !== wantSource) continue;

    const t0 = Date.parse(entry.created_at);
    const after = list.filter((e) => Date.parse(e.created_at) >= t0);
    const did = (...names: string[]) => after.some((e) => names.includes(e.event));
    const userIds = new Set(list.map((e) => e.user_id).filter((id): id is string => !!id));
    const billingAfter = (check: (userId: string) => boolean) => [...userIds].some(check);

    const reached: Record<string, boolean> = {
      landed: true,
      started: did('activation_started'),
      completed: did('activation_completed'),
      account: did('sign_up') || after.some((e) => e.event === 'authentication_completed' && e.props?.is_likely_new_account === true),
      pricing: did('pricing_viewed'),
      checkout: did('checkout_created'),
      trial: did('trial_started') || billingAfter((u) => (trialsByUser.get(u) ?? []).some((at) => at >= t0)),
      paying: did('first_payment', 'checkout_paid') || billingAfter((u) => (paidAt.get(u) ?? -Infinity) >= t0),
    };
    for (const stage of STAGES) if (reached[stage.key]) sets.get(stage.key)!.add(visitor);

    const key = `${attribution.source}|${attribution.medium}|${attribution.campaign}`;
    const row = sources.get(key) ?? { ...attribution, landed: 0, accounts: 0, paying: 0 };
    row.landed++;
    if (reached.account) row.accounts++;
    if (reached.paying) row.paying++;
    sources.set(key, row);
  }

  const cohort = sets.get('landed')!.size;
  const steps = STAGES.map((stage, i) => {
    const set = sets.get(stage.key)!;
    let pctOfPrev: number | null = null;
    if (i > 0) {
      const prev = sets.get(STAGES[i - 1].key)!;
      let both = 0;
      for (const v of set) if (prev.has(v)) both++;
      pctOfPrev = prev.size ? pct(both, prev.size) : null;
    }
    return { ...stage, count: set.size, pctOfCohort: pct(set.size, cohort), pctOfPrev };
  });

  return {
    cohort,
    steps,
    sources: [...sources.values()].sort((a, b) => b.landed - a.landed || b.paying - a.paying).slice(0, 25),
  };
}

// ── Accounts ──────────────────────────────────────────────────────────────

export interface AccountsSummary {
  /** Sign-ups recorded through consented analytics. */
  trackedSignUps: number;
  /** Existing accounts that signed in again (consented analytics). */
  returningSignIns: number;
}

export function summarizeAccounts(events: FunnelEventRow[], start: number): AccountsSummary {
  const signedUp = new Set<string>();
  const signedIn = new Set<string>();
  for (const e of events) {
    if (!e.user_id || Date.parse(e.created_at) < start) continue;
    if (e.event === 'sign_up') signedUp.add(e.user_id);
    if (e.event === 'authentication_completed') {
      if (e.props?.is_likely_new_account === true) signedUp.add(e.user_id);
      else signedIn.add(e.user_id);
    }
  }
  for (const id of signedUp) signedIn.delete(id);
  return { trackedSignUps: signedUp.size, returningSignIns: signedIn.size };
}

// ── Billing ───────────────────────────────────────────────────────────────

export interface MoneyByCurrency { [currency: string]: number }

export interface BillingSummary {
  newPayingCustomers: number;
  newCustomerRevenue: MoneyByCurrency;
  recurringPayments: number;
  recurringRevenue: MoneyByCurrency;
  trialsStarted: number;
  refunds: number;
  refundedAmount: MoneyByCurrency;
  failedPayments: number;
}

function add(map: MoneyByCurrency, currency: string | null, cents: number | null): void {
  if (!cents) return;
  const c = (currency ?? '???').toUpperCase();
  map[c] = (map[c] ?? 0) + cents;
}

/**
 * Billing in the window. A user's first real payment ever makes them a new
 * paying customer (in the window it happened); every later payment is
 * recurring. Each webhook delivery is one row already (see billing.ts).
 */
export function summarizeBilling(rows: BillingReportRow[], start: number, includeTest = false): BillingSummary {
  const usable = rows.filter((r) => includeTest || !r.test_mode);
  const firstPaid = new Map<string, BillingReportRow>();
  for (const r of [...usable].sort((a, b) => Date.parse(a.occurred_at) - Date.parse(b.occurred_at))) {
    if (r.kind === 'payment' && (r.amount_cents ?? 0) > 0 && !firstPaid.has(r.user_id)) firstPaid.set(r.user_id, r);
  }
  const firstRows = new Set(firstPaid.values());

  const summary: BillingSummary = {
    newPayingCustomers: 0, newCustomerRevenue: {},
    recurringPayments: 0, recurringRevenue: {},
    trialsStarted: 0, refunds: 0, refundedAmount: {}, failedPayments: 0,
  };
  for (const r of usable) {
    if (Date.parse(r.occurred_at) < start) continue;
    if (r.kind === 'payment' && (r.amount_cents ?? 0) > 0) {
      if (firstRows.has(r)) { summary.newPayingCustomers++; add(summary.newCustomerRevenue, r.currency, r.amount_cents); }
      else { summary.recurringPayments++; add(summary.recurringRevenue, r.currency, r.amount_cents); }
    } else if (r.kind === 'trial_started') summary.trialsStarted++;
    else if (r.kind === 'refund') { summary.refunds++; add(summary.refundedAmount, r.currency, r.amount_cents); }
    else if (r.kind === 'payment_failed') summary.failedPayments++;
  }
  return summary;
}
