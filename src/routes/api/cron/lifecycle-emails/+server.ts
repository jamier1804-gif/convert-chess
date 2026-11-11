// POST /api/cron/lifecycle-emails — runs the administrative trial-ending
// reminder plus the free-account training emails (welcome + one come-back
// nudge), which are soft opt-in with a signed one-click unsubscribe — see
// $lib/server/trainingEmails.ts. Abandoned-checkout emails stay disabled.
// Each scan is isolated so one failing can't block the others.
//
// This app has no paid Render cron add-on, so a free GitHub Actions
// schedule pings this endpoint every few hours instead (see
// .github/workflows/lifecycle-emails.yml). Guarded by a shared secret
// rather than a user session, since there's no human signed in when a
// scheduled workflow calls it.

import { json, error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { runComeBackScan, runTrialEndingScan, runWeeklyReportScan, runWelcomeScan } from '$lib/server/lifecycleEmails';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
  const secret = env.LIFECYCLE_CRON_SECRET;
  if (!secret) throw error(503, 'Lifecycle cron not configured');
  if (request.headers.get('x-cron-secret') !== secret) throw error(401, 'Invalid cron secret');

  const run = async <T>(scan: () => Promise<T>): Promise<T | { error: string }> => {
    try { return await scan(); } catch (e: any) { console.error('[lifecycle]', e?.message ?? e); return { error: String(e?.message ?? e) }; }
  };
  const trialEnding = await run(runTrialEndingScan);
  const welcome = await run(runWelcomeScan);
  const comeBack = await run(runComeBackScan);
  const weeklyReport = await run(runWeeklyReportScan);
  return json({ ok: true, trialEnding, welcome, comeBack, weeklyReport });
};
