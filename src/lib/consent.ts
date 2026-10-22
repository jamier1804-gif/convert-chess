// Analytics consent — gates the persistent cross-session tracking ID in
// analytics.ts (`cc_anon_id` in localStorage), not the app's functional
// storage (auth session, saved game state and interface preferences).
//
// Until a choice is recorded, analytics.track() no-ops entirely: no ID is
// created, nothing is queued or sent. Declining also no-ops permanently.
// This is a simple, free opt-in/opt-out — no dark patterns, no re-prompting
// once a choice is made.

const KEY = 'cc_analytics_consent';

export type ConsentState = 'accepted' | 'declined' | null;

// The choice made this visit, kept in memory too: if storage is blocked or
// fails, the banner still mustn't come back on the next page after a click.
let chosenThisVisit: ConsentState = null;

export function getAnalyticsConsent(): ConsentState {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'accepted' || v === 'declined' ? v : chosenThisVisit;
  } catch {
    return chosenThisVisit;
  }
}

export function setAnalyticsConsent(state: 'accepted' | 'declined'): void {
  chosenThisVisit = state;
  try {
    localStorage.setItem(KEY, state);
    if (state === 'declined') {
      localStorage.removeItem('cc_anon_id');
      localStorage.removeItem('cc_acq');
      sessionStorage.removeItem('cc_session');
      sessionStorage.removeItem('cc-analytics-debug');
      sessionStorage.removeItem('cc_landed');
      try {
        const w = window as unknown as { dataLayer?: unknown[]; __ccAnalyticsEvents?: unknown[] };
        if (Array.isArray(w.dataLayer)) w.dataLayer.length = 0;
        if (Array.isArray(w.__ccAnalyticsEvents)) w.__ccAnalyticsEvents.length = 0;
      } catch { /* not running in a browser */ }
      try { window.dispatchEvent(new CustomEvent('cc:analytics-withdrawn')); }
      catch { /* not running in a browser */ }
    } else {
      // Lets Google Analytics load mid-visit ($lib/googleAnalytics.ts).
      try { window.dispatchEvent(new CustomEvent('cc:analytics-granted')); }
      catch { /* not running in a browser */ }
    }
  } catch {
    // storage disabled — the choice holds for this visit only, so the banner
    // asks again next visit (never track without a recorded choice).
  }
}
