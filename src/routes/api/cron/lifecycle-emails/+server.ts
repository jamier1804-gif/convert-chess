// POST /api/cron/lifecycle-emails — runs the trial-ending and
// abandoned-checkout scans (see $lib/server/lifecycleEmails.ts).
//
// This app has no paid Render cron add-on, so a free GitHub Actions
// schedule pings this endpoint every few hours instead (see
// .github/workflows/lifecycle-emails.yml). Guarded by a shared secret
// rather than a user session, since there's no human signed in when a
// scheduled workflow calls it.

import { json, error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { runTrialEndingScan, runAbandonedCheckoutScan } from '$lib/server/lifecycleEmails';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
  const secret = env.LIFECYCLE_CRON_SECRET;
  if (!secret) throw error(503, 'Lifecycle cron not configured');
  if (request.headers.get('x-cron-secret') !== secret) throw error(401, 'Invalid cron secret');

  const [trialEnding, abandonedCheckout] = await Promise.all([
    runTrialEndingScan(),
    runAbandonedCheckoutScan(),
  ]);

  return json({ ok: true, trialEnding, abandonedCheckout });
};
