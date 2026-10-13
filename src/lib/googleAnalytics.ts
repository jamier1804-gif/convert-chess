// Google Analytics 4, loaded only for visitors who turn analytics on.
//
// Nothing from Google is requested until consent is 'accepted' (see
// $lib/consent.ts). The tag is injected from this bundled module rather than
// an inline snippet in app.html, because the site's CSP only allows scripts
// from 'self' and www.googletagmanager.com (see svelte.config.js).
//
// Page views: SvelteKit navigates without full reloads, so GA4's enhanced
// measurement option "Page changes based on browser history events" must
// stay on in the GA data stream settings — it records each route change.
//
// Withdrawing consent disables the tag for the rest of the visit and clears
// Google's _ga cookies.
//
// No personal data goes to Google: no user id is ever set, our own analytics
// events stay off window.dataLayer (see analytics.ts), and the first page
// view of a visit — the one that can carry sign-in or checkout parameters —
// is sent with every query parameter except utm_* removed.
//
// Campaign tags: GA attributes a session to the utm_* tags on its first page
// view. When a visitor turns analytics on after moving to another page, that
// page's URL has lost the tags, so the landing URL's tags are carried over
// (see firstPageLocation). Nothing new is collected: these are the same tags
// GA would have read had the visitor accepted on the page they landed on.

import { getAnalyticsConsent } from './consent';
import { ENTRY } from './entryUrl';

export const GA_MEASUREMENT_ID = 'G-WK1Q3VXZ8V';

type GtagWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  [key: `ga-disable-${string}`]: boolean | undefined;
};

let loaded = false;

function load(): void {
  const w = window as unknown as GtagWindow;
  w[`ga-disable-${GA_MEASUREMENT_ID}`] = false;
  if (loaded) return;
  loaded = true;

  w.dataLayer = w.dataLayer || [];
  // gtag must push the real `arguments` object, not an array copy.
  w.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
  };
  w.gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  w.gtag('js', new Date());
  w.gtag('config', GA_MEASUREMENT_ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    send_page_view: false,
  });
  w.gtag('event', 'page_view', {
    page_location: firstPageLocation(location.href, ENTRY.search),
    page_title: document.title,
  });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(script);
}

/** The URL with its fragment and every query parameter except utm_* removed. */
export function sanitizePageUrl(href: string): string {
  try {
    const url = new URL(href);
    const kept = new URLSearchParams();
    for (const [key, value] of url.searchParams) {
      if (key.startsWith('utm_')) kept.append(key, value);
    }
    const query = kept.toString();
    return `${url.origin}${url.pathname}${query ? `?${query}` : ''}`;
  } catch {
    return '';
  }
}

/**
 * The first page view's URL: sanitised, and given the landing URL's utm_*
 * tags when the current URL has none of its own.
 */
export function firstPageLocation(currentHref: string, entrySearch: string): string {
  const sanitized = sanitizePageUrl(currentHref);
  if (!sanitized) return sanitized;
  const url = new URL(sanitized);
  if ([...url.searchParams.keys()].some((key) => key.startsWith('utm_'))) return sanitized;
  const extra = new URLSearchParams();
  for (const [key, value] of new URLSearchParams(entrySearch)) {
    if (key.startsWith('utm_')) extra.append(key, value);
  }
  const query = extra.toString();
  return query ? `${sanitized}?${query}` : sanitized;
}

function clearGoogleCookies(): void {
  const host = location.hostname;
  const domains = ['', host, `.${host}`, `.${host.replace(/^www\./, '')}`];
  for (const raw of document.cookie.split(';')) {
    const name = raw.split('=')[0].trim();
    if (name !== '_ga' && !name.startsWith('_ga_')) continue;
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ''}`;
    }
  }
}

/**
 * Send only a narrowly defined, consented GA4 conversion. The calling code
 * supplies no email, Supabase user ID, billing customer ID or ad click ID.
 * Purchase events can include a non-identifying invoice transaction key and
 * amount so GA4 can deduplicate genuine revenue.
 *
 * Google Ads conversions still require configuring these events as GA4 key
 * events and importing them into Google Ads — this function does not do that.
 */
export function trackGA4Conversion(
  name: 'sign_up' | 'start_trial' | 'purchase',
  params: Record<string, unknown>,
): boolean {
  if (typeof window === 'undefined' || import.meta.env.DEV) return false;
  if (getAnalyticsConsent() !== 'accepted') return false;
  load();
  (window as unknown as GtagWindow).gtag?.('event', name, params);
  return true;
}

/** Call once on app start. Loads GA now if consent is already given, and follows later changes. */
export function initGoogleAnalytics(): void {
  if (import.meta.env.DEV) return;
  if (getAnalyticsConsent() === 'accepted') load();
  window.addEventListener('cc:analytics-granted', load);
  window.addEventListener('cc:analytics-withdrawn', () => {
    (window as unknown as GtagWindow)[`ga-disable-${GA_MEASUREMENT_ID}`] = true;
    clearGoogleCookies();
  });
}
