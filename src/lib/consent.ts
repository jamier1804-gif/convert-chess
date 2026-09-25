// Analytics consent — gates the persistent cross-session tracking ID in
// analytics.ts (`cc_anon_id` in localStorage), not the app's functional
// storage (auth session, pricing-experiment bucketing, checkout attribution).
//
// Until a choice is recorded, analytics.track() no-ops entirely: no ID is
// created, nothing is queued or sent. Declining also no-ops permanently.
// This is a simple, free opt-in/opt-out — no dark patterns, no re-prompting
// once a choice is made.

const KEY = 'cc_analytics_consent';

export type ConsentState = 'accepted' | 'declined' | null;

export function getAnalyticsConsent(): ConsentState {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'accepted' || v === 'declined' ? v : null;
  } catch {
    return null;
  }
}

export function setAnalyticsConsent(state: 'accepted' | 'declined'): void {
  try {
    localStorage.setItem(KEY, state);
  } catch {
    // storage disabled — the banner will just keep reappearing, which is
    // an acceptable fallback (never track without a recorded choice).
  }
}
