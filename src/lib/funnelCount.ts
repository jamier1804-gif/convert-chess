// Client side of the anonymous funnel counts (see $lib/funnelSteps.ts).
//
// Deliberately stores nothing on the device: the landing page's
// utm_campaign is kept in a module variable, so it lasts for client-side
// navigation within the tab and is gone on a full reload or a new tab.

import { browser } from '$app/environment';
import { normalizeCampaign, type FunnelStep } from './funnelSteps';

let campaign: string | null = null;

function landingCampaign(): string {
  if (campaign === null) {
    try {
      campaign = normalizeCampaign(new URLSearchParams(location.search).get('utm_campaign'));
    } catch {
      campaign = '(none)';
    }
  }
  return campaign;
}

const countedThisPage = new Set<FunnelStep>();

/** Like countStep, but at most once per page load (e.g. 'first_play'). */
export function countStepOnce(step: FunnelStep): void {
  if (countedThisPage.has(step)) return;
  countedThisPage.add(step);
  countStep(step);
}

/** Adds one to today's count for `step`. Fire-and-forget; never throws. */
export function countStep(step: FunnelStep): void {
  if (!browser || import.meta.env.DEV) return;
  // A production build run locally (QA scripts) must not count as real visitors.
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;
  try {
    const body = JSON.stringify({ step, campaign: landingCampaign() });
    const sent = navigator.sendBeacon?.('/api/metrics/step', new Blob([body], { type: 'application/json' }));
    if (!sent) {
      void fetch('/api/metrics/step', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
        credentials: 'omit',
      }).catch(() => {});
    }
  } catch {
    /* counting must never affect the page */
  }
}
