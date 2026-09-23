// GET /api/admin/funnel — the sales funnel from pricing to paid, built
// entirely from events already fired by the existing analytics pipeline
// (see src/lib/analytics.ts). Admin-only.
//
// Counting basis: DISTINCT anonymous_id per step within the window. That id
// is stable per browser and does NOT change at login (see
// supabase/analytics_events.sql), so it stays a consistent actor key across
// the whole funnel.
//
// This is a lightweight approximation, not an exact ledger: a visitor who
// clears localStorage mid-funnel (private window, browser switch) will be
// undercounted at whichever step they resume on. Good enough for "where
// are people dropping off", not for board-deck-grade attribution.

import { json, error } from '@sveltejs/kit';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireAdmin } from '$lib/server/admin';
import type { RequestHandler } from './$types';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const FUNNEL_STEPS = [
  { key: 'landed', label: 'Homepage viewed', event: 'home_viewed' },
  { key: 'activation_started', label: 'Lesson or run started', event: 'activation_started' },
  { key: 'activation_completed', label: 'Lesson or run completed', event: 'activation_completed' },
  { key: 'authenticated', label: 'Account created / sign-in completed', event: 'authentication_completed' },
  { key: 'pricing_viewed', label: 'Pricing viewed', event: 'pricing_viewed' },
  { key: 'checkout_created', label: 'Checkout created', event: 'checkout_created' },
  { key: 'trial_started', label: 'Trial started', event: 'trial_started' },
  { key: 'paid', label: 'Paid', event: 'checkout_paid' },
] as const;

const DEFAULT_DAYS = 30;
const MAX_DAYS = 180;
// Bounds one query's row count on a free-tier DB — funnels here are read as
// an approximation of relative drop-off, not an exact ledger (see header).
const ROW_CAP = 20_000;

export const GET: RequestHandler = async ({ request, url }) => {
  await requireAdmin(request);

  const days = Math.min(MAX_DAYS, Math.max(1, Number(url.searchParams.get('days')) || DEFAULT_DAYS));
  const since = new Date(Date.now() - days * 86_400_000).toISOString();

  const counted = await Promise.all(
    FUNNEL_STEPS.map(async (step) => {
      const { data, error: dbErr } = await supabase
        .from('analytics_events')
        .select('anonymous_id')
        .eq('event', step.event)
        .eq('environment', 'production')
        .gte('created_at', since)
        .limit(ROW_CAP);
      if (dbErr) throw error(500, `Funnel query failed for ${step.event}: ${dbErr.message}`);
      const count = new Set((data ?? []).map((r: { anonymous_id: string }) => r.anonymous_id)).size;
      return { ...step, count };
    }),
  );

  const first = counted[0]?.count ?? 0;
  const steps = counted.map((s, i) => ({
    key: s.key,
    label: s.label,
    count: s.count,
    pctOfFirst: first ? Math.round((s.count / first) * 100) : 0,
    pctOfPrev: i > 0 && counted[i - 1].count ? Math.round((s.count / counted[i - 1].count) * 100) : null,
  }));

  return json({ days, since, steps });
};
