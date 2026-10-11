// GET /api/admin/funnel?days=30[&source=reddit][&includeTest=1] — admin only.
//
// Three sections (see $lib/server/funnel.ts for exactly what each counts):
//  * journey  — visitors who landed in the window, followed through each
//               stage. Consented analytics only (analytics_events).
//  * accounts — new accounts from Supabase Auth (everyone), plus tracked
//               sign-ups and returning sign-ins from consented analytics.
//  * billing  — new paying customers, renewals, trials and refunds from
//               billing_events (every customer; test-mode payments excluded
//               unless includeTest=1).
//
// Only counts and totals leave this endpoint — never ids, emails or
// per-person rows.

import { json, error } from '@sveltejs/kit';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireAdmin } from '$lib/server/admin';
import {
  FUNNEL_EVENT_NAMES,
  buildJourney,
  summarizeAccounts,
  summarizeBilling,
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

async function countNewAccounts(since: number): Promise<number | null> {
  let count = 0;
  for (let page = 1; page <= 100; page++) {
    const { data, error: err } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (err) return null;
    for (const u of data.users) if (Date.parse(u.created_at) >= since) count++;
    if (data.users.length < 1000) break;
  }
  return count;
}

export const GET: RequestHandler = async ({ request, url }) => {
  await requireAdmin(request);

  const requested = Number(url.searchParams.get('days'));
  const days = WINDOWS.has(requested) ? requested : 30;
  const start = Date.now() - days * 86_400_000;
  const since = new Date(start).toISOString();
  const source = url.searchParams.get('source')?.trim().toLowerCase() || null;
  const includeTest = url.searchParams.get('includeTest') === '1';

  let events: FunnelEventRow[];
  try {
    events = await fetchPaged<FunnelEventRow>((from, to) => supabase
      .from('analytics_events')
      .select('anonymous_id, user_id, event, created_at, path, acquisition, props')
      .eq('environment', 'production')
      .in('event', [...FUNNEL_EVENT_NAMES])
      .gte('created_at', since)
      .order('created_at', { ascending: true })
      .range(from, to));
  } catch (e: any) {
    throw error(500, `Funnel query failed: ${e.message}`);
  }

  // Missing until supabase/20261012_funnel_billing_events.sql has run.
  let billing: BillingReportRow[] = [];
  let billingAvailable = true;
  try {
    billing = await fetchPaged<BillingReportRow>((from, to) => supabase
      .from('billing_events')
      .select('user_id, kind, amount_cents, currency, occurred_at, test_mode')
      .order('occurred_at', { ascending: true })
      .range(from, to));
  } catch {
    billingAvailable = false;
  }

  const everyone = buildJourney(events, billing, { start });
  const journey = source ? buildJourney(events, billing, { start, source }) : everyone;

  return json({
    days,
    since,
    source,
    sourceOptions: [...new Set(everyone.sources.map((s) => s.source))],
    journey,
    accounts: { allNewAccounts: await countNewAccounts(start), ...summarizeAccounts(events, start) },
    billingAvailable,
    includeTest,
    billing: billingAvailable ? summarizeBilling(billing, start, includeTest) : null,
  });
};
