// Client side of the anonymous funnel counts (see $lib/funnelSteps.ts).
//
// Prefers the current page's own utm_campaign, cached in a module variable
// for the rest of the tab's client-side navigation. Falls back to the
// tab-scoped sessionStorage entry $lib/attribution.ts's landingAttribution()
// already keeps, since that's what survives a full-page reload -- notably
// the round trip through Google OAuth, which returns to a URL without utm
// params. No new device storage: it's the same entry analytics.ts reads.

import { browser } from '$app/environment';
import { landingAttribution } from './attribution';
import { normalizeCampaign, type FunnelStep } from './funnelSteps';

let campaign: string | null = null;

/** Pure choice: the current URL's utm_campaign wins; else the stored landing campaign; else '(none)'. */
export function chooseLandingCampaign(urlSearch: string, storedCampaign: string | null | undefined): string {
  const fromUrl = normalizeCampaign(new URLSearchParams(urlSearch).get('utm_campaign'));
  return fromUrl !== '(none)' ? fromUrl : normalizeCampaign(storedCampaign);
}

export function landingCampaign(): string {
  if (campaign === null) {
    let storedCampaign: string | undefined;
    try {
      storedCampaign = landingAttribution().utm_campaign;
    } catch {
      storedCampaign = undefined;
    }
    try {
      campaign = chooseLandingCampaign(location.search, storedCampaign);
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
