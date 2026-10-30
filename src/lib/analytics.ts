// First-party product counts. The server increments an aggregate row directly:
// no event row, cookie, browser/session ID, account ID or arbitrary props.

import { env as pubEnv } from '$env/dynamic/public';
import { landingAttribution, landingAttributionFromSearch } from './attribution';
import { ENTRY, utmFromSearch } from './entryUrl';

export { utmFromSearch };

type Props = Record<string, unknown>;
const NETWORK_ENABLED = !import.meta.env.DEV || pubEnv.PUBLIC_ANALYTICS_FORCE_SEND === '1';
const sentOnce = new Set<string>();

function optedOut(): boolean {
  try {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    return nav.globalPrivacyControl === true
      || nav.doNotTrack === '1'
      || localStorage.getItem('cc_aggregate_metrics') === 'off';
  } catch {
    return false;
  }
}

function safePath(path: string): string {
  const clean = path.split('?')[0].slice(0, 160);
  return clean.startsWith('/') && !clean.startsWith('//') ? clean : '/';
}

function send(event: string, path = location.pathname): void {
  if (!NETWORK_ENABLED || optedOut() || !/^[a-z][a-z0-9_]{1,63}$/.test(event)) return;
  try {
    // landingAttribution() is sessionStorage-backed (survives a hard reload,
    // e.g. an OAuth round trip); a current-page param overrides it, same
    // precedence the old ENTRY.search-based merge had.
    const attribution = { ...landingAttribution(), ...landingAttributionFromSearch(location.search) };
    const body = JSON.stringify({ event, path: safePath(path), attribution });
    const beaconed = navigator.sendBeacon?.('/api/metrics/event', new Blob([body], { type: 'application/json' }));
    if (!beaconed) {
      void fetch('/api/metrics/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        keepalive: true,
        body,
      }).catch(() => {});
    }
  } catch {
    // Metrics must never affect the product.
  }
}

/** Props remain accepted so product calls stay readable, but are never sent. */
export function track(event: string, _props: Props = {}): void {
  if (typeof window === 'undefined') return;
  send(event);
}

/** Deliberately does not link a signed-in account to browser activity. */
export function identify(_user: { id: string } | null | undefined): void {}

export function trackLanding(): void {
  if (typeof window === 'undefined' || sentOnce.has('landing_page_view')) return;
  sentOnce.add('landing_page_view');
  send('landing_page_view', ENTRY.path || '/');
}

export function setAggregateMetricsEnabled(enabled: boolean): void {
  try { localStorage.setItem('cc_aggregate_metrics', enabled ? 'on' : 'off'); } catch { /* ignored */ }
  window.dispatchEvent(new CustomEvent('cc:aggregate-metrics-change', { detail: { enabled } }));
}

export function aggregateMetricsEnabled(): boolean {
  return typeof window !== 'undefined' && !optedOut();
}
