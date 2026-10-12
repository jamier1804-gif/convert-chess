// Where this visit entered the site, captured once when the app first loads.
//
// Held in memory only — reading location/document.referrer stores and sends
// nothing. Analytics ($lib/analytics.ts) and Google Analytics
// ($lib/googleAnalytics.ts) read it after consent, so a visitor who opts in
// on their second page is still attributed to the URL (and utm_* tags) they
// actually landed on.

export const ENTRY = typeof window === 'undefined'
  ? { path: '', search: '', referrer: '' }
  : { path: location.pathname, search: location.search, referrer: document.referrer || '' };

/** utm_* tags (source, medium, campaign, term, content) from a query string. */
export function utmFromSearch(search: string): Record<string, string> {
  const p = new URLSearchParams(search);
  const utm: Record<string, string> = {};
  for (const k of ['source', 'medium', 'campaign', 'term', 'content']) {
    const v = p.get('utm_' + k);
    if (v) utm[k] = v.slice(0, 128);
  }
  return utm;
}
