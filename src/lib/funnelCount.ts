// Client side of the anonymous funnel counts (see $lib/funnelSteps.ts).
//
// The landing page's utm_campaign comes from the landing attribution (attribution.ts), which keeps it for the tab in
// sessionStorage: so a full reload in the same tab, above all the return from Google sign-in, still counts towards the
// campaign the visitor came from. (Kept in a module variable alone, it was lost there, and every sign-up from an ad
// was counted as '(none)'.) Nothing outlives the tab.

import { browser } from '$app/environment';
import { landingAttribution } from './attribution';
import { normalizeCampaign, type FunnelStep } from './funnelSteps';

let campaign: string | null = null;

function landingCampaign(): string {
  if (campaign === null) {
    try {
      campaign = normalizeCampaign(landingAttribution().utm_campaign ?? new URLSearchParams(location.search).get('utm_campaign'));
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
