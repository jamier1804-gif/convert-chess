// Optional visitor analytics was retired in October 2026. Keep this small
// compatibility module while old track() calls are removed gradually: they
// all see analytics as declined and therefore cannot create IDs or send data.

const KEY = 'cc_analytics_consent';

export type ConsentState = 'accepted' | 'declined' | null;

export function getAnalyticsConsent(): ConsentState {
  return 'declined';
}

/** Remove data left on a browser by the former opt-in analytics system. */
export function retireOptionalAnalytics(): void {
  try {
    localStorage.setItem(KEY, 'declined');
    localStorage.removeItem('cc_anon_id');
    localStorage.removeItem('cc_acq');
    sessionStorage.removeItem('cc_session');
    sessionStorage.removeItem('cc-analytics-debug');
    sessionStorage.removeItem('cc_landed');
  } catch { /* storage unavailable */ }
  try {
    const w = window as unknown as { dataLayer?: unknown[]; __ccAnalyticsEvents?: unknown[] };
    if (Array.isArray(w.dataLayer)) w.dataLayer.length = 0;
    if (Array.isArray(w.__ccAnalyticsEvents)) w.__ccAnalyticsEvents.length = 0;
    for (const raw of document.cookie.split(';')) {
      const name = raw.split('=')[0].trim();
      if (name !== '_ga' && !name.startsWith('_ga_') && name !== '_rdt_uuid') continue;
      const host = location.hostname;
      for (const domain of ['', host, `.${host}`, `.${host.replace(/^www\./, '')}`]) {
        document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ''}`;
      }
    }
    window.dispatchEvent(new CustomEvent('cc:analytics-withdrawn'));
  } catch { /* not running in a browser */ }
}

/** Kept for account-deletion and older callers; analytics cannot be re-enabled. */
export function setAnalyticsConsent(_state: 'accepted' | 'declined'): void {
  retireOptionalAnalytics();
}
