// GET /api/admin/funnel?days=30[&source=reddit][&medium=paid][&preBaseline=1][&includeTest=1] — admin only.
//
// Three sections (see $lib/server/funnel.ts for exactly what each counts):
//  * journey  — visitors who landed in the window, followed through each
//               stage. Consented analytics only (analytics_events), with
//               admin browsers left out.
//  * accounts — new accounts from Supabase Auth (everyone), plus tracked
//               sign-ups and returning sign-ins from consented analytics.
//  * billing  — new paying customers, renewals, trials and refunds from
//               billing_events (every customer; test-mode payments excluded
//               unless includeTest=1).
//
// Journey and accounts start no earlier than the reporting baseline
// (2026-10-12 01:00 BST), or with preBaseline=1 no earlier than the consent
// gate (2026-09-25). Billing uses the requested window as-is: it doesn't
// depend on analytics.
//
// Only counts and totals leave this endpoint — never ids, emails or
// per-person rows.

import { json, error } from '@sveltejs/kit';
import { createClient, type User } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { isAdminEmail, requireReportViewer } from '$lib/server/admin';
import { COACH_FUNNEL } from '$lib/funnelSteps';
import {
  FUNNEL_EVENT_NAMES,
  adminVisitorIds,
  buildJourney,
  reportingStart,
  summarizeAccounts,
  summarizeBilling,
  type ActivityRow,
  type BillingReportRow,
  type FunnelEventRow,
} from '$lib/server/funnel';
import type { RequestHandler } from './$types';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const WINDOWS = new Set([7, 30, 90]);
const PAGE = 1000; // PostgREST's per-request row limit
const MAX_ROWS = 100_000;

async function fetchPaged<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string; code?: string } | null }>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; from < MAX_ROWS; from += PAGE) {
    const { data, error: err } = await page(from, from + PAGE - 1);
    if (err) throw Object.assign(new Error(err.message), { code: err.code });
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  return rows;
}

/** Every auth user (id, email, created_at), or null if the listing failed. */
async function listAllUsers(): Promise<User[] | null> {
  const users: User[] = [];
  for (let page = 1; page <= 100; page++) {
    const { data, error: err } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (err) return null;
    users.push(...data.users);
    if (data.users.length < 1000) break;
  }
  return users;
}

export const GET: RequestHandler = async ({ request, url }) => {
  await requireReportViewer(request);

  const requested = Number(url.searchParams.get('days'));
  const days = WINDOWS.has(requested) ? requested : 30;
  const windowStart = Date.now() - days * 86_400_000;
  const preBaseline = url.searchParams.get('preBaseline') === '1';
  const { start, clippedTo } = reportingStart(windowStart, preBaseline);
  const since = new Date(start).toISOString();
  const source = url.searchParams.get('source')?.trim().toLowerCase() || null;
  const medium = url.searchParams.get('medium')?.trim().toLowerCase() || null;
  const includeTest = url.searchParams.get('includeTest') === '1';

  const users = await listAllUsers();
  const adminUserIds = new Set((users ?? []).filter((u) => isAdminEmail(u.email)).map((u) => u.id));

  let events: FunnelEventRow[];
  let activity: ActivityRow[];
  try {
    events = await fetchPaged<FunnelEventRow>((from, to) => supabase
      .from('analytics_events')
      .select('anonymous_id, user_id, event, created_at, path, acquisition, props')
      .eq('environment', 'production')
      .in('event', [...FUNNEL_EVENT_NAMES])
      .gte('created_at', since)
      .order('created_at', { ascending: true })
      .range(from, to));
    // Any event, at any time (not just funnel events in the window), that
    // marks a browser as ours: an /admin page, or signed in as an admin.
    const adminFilter = [
      'path.eq./admin',
      'path.like./admin/*',
      ...(adminUserIds.size ? [`user_id.in.(${[...adminUserIds].join(',')})`] : []),
    ].join(',');
    activity = await fetchPaged<ActivityRow>((from, to) => supabase
      .from('analytics_events')
      .select('anonymous_id, user_id, path')
      .eq('environment', 'production')
      .or(adminFilter)
      .order('id', { ascending: true })
      .range(from, to));
  } catch (e: any) {
    throw error(500, `Funnel query failed: ${e.message}`);
  }
  const excludeVisitors = adminVisitorIds(activity, adminUserIds);
  const adminVisitorsInPeriod = new Set(events.filter((e) => excludeVisitors.has(e.anonymous_id)).map((e) => e.anonymous_id)).size;

  // Missing until supabase/20261012_funnel_billing_events.sql has run.
  let billing: BillingReportRow[] = [];
  let billingAvailable = true;
  try {
    billing = await fetchPaged<BillingReportRow>((from, to) => supabase
      .from('billing_events')
      .select('user_id, kind, amount_cents, currency, occurred_at, test_mode, affiliate_code, utm_source, utm_medium, utm_campaign')
      .order('occurred_at', { ascending: true })
      .range(from, to));
  } catch {
    billingAvailable = false;
  }

  type AggregateEventRow = { event: string; path: string; affiliate: string; utm_source: string; utm_medium: string; utm_campaign: string; count: number };
  let aggregateEvents: AggregateEventRow[] = [];
  let aggregateEventsAvailable = true;
  try {
    aggregateEvents = await fetchPaged<AggregateEventRow>((from, to) => supabase
      .from('product_event_counts')
      .select('event, path, affiliate, utm_source, utm_medium, utm_campaign, count')
      .gte('day', new Date(windowStart).toISOString().slice(0, 10))
      .order('count', { ascending: false })
      .range(from, to));
  } catch {
    aggregateEventsAvailable = false;
  }

  // The anonymous step counters (every visitor, no consent needed): what the coach funnel is read from since the
  // per-visitor log stopped on 27 Oct 2026. Test traffic (deploy checks, QA) is left out.
  let stepCounts: Array<{ step: string; label: string; count: number }> = [];
  let allSteps: Record<string, number> = {};
  let stepsByCampaign: Record<string, Record<string, number>> = {};
  try {
    const rows = await fetchPaged<{ step: string; campaign: string; count: number }>((from, to) => supabase
      .from('funnel_step_counts')
      .select('step, campaign, count')
      .gte('day', new Date(windowStart).toISOString().slice(0, 10))
      .range(from, to));
    for (const r of rows) {
      if (/^(deploy_check|qa|outage_check|pixel_check|qa_check)/.test(r.campaign)) continue;
      allSteps[r.step] = (allSteps[r.step] ?? 0) + r.count;
      (stepsByCampaign[r.campaign] ??= {})[r.step] = (stepsByCampaign[r.campaign][r.step] ?? 0) + r.count;
    }
    stepCounts = COACH_FUNNEL.map(({ step, label }) => ({ step, label, count: allSteps[step] ?? 0 }));
  } catch {
    allSteps = {}; stepsByCampaign = {};
  }

  const everyone = buildJourney(events, billing, { start, excludeVisitors });
  const journey = source || medium ? buildJourney(events, billing, { start, source, medium, excludeVisitors }) : everyone;

  return json({
    days,
    since,
    windowStart: new Date(windowStart).toISOString(),
    clippedTo,
    preBaseline,
    source,
    medium,
    sourceOptions: [...new Set(everyone.sources.map((s) => s.source))],
    journey,
    excluded: { adminVisitors: adminVisitorsInPeriod },
    // Same period as the journey, so tracked sign-ups compare with all of them.
    accounts: {
      allNewAccounts: users ? users.filter((u) => !adminUserIds.has(u.id) && Date.parse(u.created_at) >= start).length : null,
      ...summarizeAccounts(events, start, adminUserIds),
    },
    billingAvailable,
    includeTest,
    billing: billingAvailable ? summarizeBilling(billing, windowStart, includeTest) : null,
    aggregateEventsAvailable,
    aggregateEvents,
    stepCounts,
    allSteps,
    stepsByCampaign,
  });
};
