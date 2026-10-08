// POST /api/cron/lifecycle-emails — runs the administrative trial-ending
// reminder and the opt-in "reviews due" reminder (which carries a signed
// one-click unsubscribe). Other marketing lifecycle sends stay disabled
// unless a compliant opt-in/unsubscribe system is added for them.
//
// This app has no paid Render cron add-on, so a free GitHub Actions
// schedule pings this endpoint every few hours instead (see
// .github/workflows/lifecycle-emails.yml). Guarded by a shared secret
// rather than a user session, since there's no human signed in when a
// scheduled workflow calls it.

import { json, error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { runReviewDueScan, runTrialEndingScan } from '$lib/server/lifecycleEmails';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
  const secret = env.LIFECYCLE_CRON_SECRET;
  if (!secret) throw error(503, 'Lifecycle cron not configured');
  if (request.headers.get('x-cron-secret') !== secret) throw error(401, 'Invalid cron secret');

  const trialEnding = await runTrialEndingScan();
  // Isolated so a reminders problem (e.g. its tables not migrated yet)
  // can't hide that the trial scan already ran.
  const reviewsDue = await runReviewDueScan().catch((e: unknown) => {
    console.error('[cron] review reminder scan failed:', e);
    return { error: e instanceof Error ? e.message : String(e) };
  });
  return json({ ok: true, trialEnding, reviewsDue });
};
