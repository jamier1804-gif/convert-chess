import { dev } from '$app/environment';
import { browser } from '$app/environment';
import { PUBLIC_GA4_ID } from '$env/static/public';
import { landingAttribution } from '$lib/attribution';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (command: string, ...args: unknown[]) => void;
  }
}

let gtagLoaded = false;

const OPT_OUT_KEY = 'cc_ads_optout';

/** The visitor chose "Do not sell or share my info" (see /privacy#your-choices). */
export function adsOptedOut(): boolean {
  if (!browser) return false;
  try { return localStorage.getItem(OPT_OUT_KEY) === '1'; } catch { return false; }
}

/** Returns true if the user has opted out of analytics via GPC, DNT or the site's own opt-out. */
function isOptedOut(): boolean {
  if (!browser) return true;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.globalPrivacyControl === true || nav.doNotTrack === '1' || adsOptedOut();
}

/**
 * Where measurement stays cookieless whatever happens: the UK, the EEA and
 * Switzerland, which need consent first (and there's no banner, see below).
 * Google picks the most specific default for the visitor's region.
 */
const CONSENT_REQUIRED_REGIONS = [
  'GB', 'IE', 'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IT', 'LV', 'LT',
  'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'CH',
];

const DENIED = { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' } as const;

/** Remove Google's cookies from this browser (an opt-out, or the old banner's leftovers). */
function clearGoogleCookies(): void {
  try {
    for (const raw of document.cookie.split(';')) {
      const name = raw.split('=')[0].trim();
      if (!/^(_ga|_ga_.*|_gid|_gat.*|_gac_.*|_gcl_.*)$/.test(name)) continue;
      const host = location.hostname.replace(/^www\./, '');
      for (const domain of ['', location.hostname, `.${host}`]) {
        document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ''}`;
      }
    }
  } catch {
    /* optional browser storage */
  }
}

/** Record (or undo) "Do not sell or share my info": Google is told at once and its cookies go. */
export function setAdsOptOut(optOut: boolean): void {
  if (!browser) return;
  try {
    if (optOut) localStorage.setItem(OPT_OUT_KEY, '1');
    else localStorage.removeItem(OPT_OUT_KEY);
  } catch { /* storage unavailable: nothing to remember it in */ }
  if (optOut) {
    window.gtag?.('consent', 'update', DENIED);
    clearGoogleCookies();
  }
}

/** Load gtag.js once, before any gtag calls. Pass the CSP nonce if available. */
export function initGtag(nonce?: string): void {
  if (!browser || gtagLoaded || !PUBLIC_GA4_ID || dev) {
    if (!PUBLIC_GA4_ID && !gtagLoaded) {
      console.debug('[GA4] PUBLIC_GA4_ID not set, GA4 disabled');
      gtagLoaded = true; // Mark as loaded to avoid repeated attempts
    }
    return;
  }

  if (typeof window.gtag !== 'undefined') {
    gtagLoaded = true;
    return;
  }

  // Initialize dataLayer array before loading script
  window.dataLayer = window.dataLayer || [];

  // Create gtag wrapper function
  window.gtag = function (...args: unknown[]) {
    window.dataLayer?.push(arguments);
  };

  // No consent banner (removed 31 Oct 2026: on phones it covered the board
  // for every ad visitor). In the UK, EEA and Switzerland Google's tags stay
  // cookieless, everything denied. Elsewhere (the US, Canada, Australia, New
  // Zealand) they may set measurement cookies so Google Ads can see which
  // clicks led to trials; ads are never personalised, and anyone can opt out
  // (GPC, Do Not Track, or the footer's "Do not sell or share my info").
  if (isOptedOut()) {
    window.gtag('consent', 'default', DENIED);
    clearGoogleCookies();
  } else {
    window.gtag('consent', 'default', { ...DENIED, region: CONSENT_REQUIRED_REGIONS });
    window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'denied' });
  }
  window.gtag('js', new Date());
  try { localStorage.removeItem('cc_analytics_consent'); } catch { /* optional browser storage */ }

  // Load the gtag script
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${PUBLIC_GA4_ID}`;
  if (nonce) script.nonce = nonce;
  script.onload = () => {
    gtagLoaded = true;
    // Configure after script loads
    if (window.gtag && PUBLIC_GA4_ID) {
      const debugMode = new URLSearchParams(window.location.search).get('debug_mode') === '1';
      window.gtag('config', PUBLIC_GA4_ID, {
        send_page_view: false, // We'll send page_view on navigation
        ...(debugMode ? { debug_mode: true } : {}),
      });
    }
  };
  script.onerror = () => {
    console.warn('[GA4] Failed to load gtag.js');
    gtagLoaded = true;
  };

  document.head.appendChild(script);
  gtagLoaded = true;
}

/** Track an event; no-op if opted out, on server, in dev, or if PUBLIC_GA4_ID is missing. */
export function track(name: string, params?: Record<string, unknown>): void {
  if (!browser || !PUBLIC_GA4_ID || dev || isOptedOut() || typeof window.gtag !== 'function') {
    return;
  }
  const eventParams: Record<string, unknown> = { ...params };
  // The search term and match type behind this visit, if it came from Google
  // Ads — same sessionStorage-cached capture the product counter uses, so
  // the two line up when comparing funnels per keyword.
  const { kw, mt } = landingAttribution();
  if (kw) eventParams.kw = kw;
  if (mt) eventParams.mt = mt;
  // Add debug_mode if ?debug_mode=1 is present
  const searchParams = new URLSearchParams(window.location.search);
  if (searchParams.get('debug_mode') === '1') {
    eventParams.debug_mode = true;
  }
  window.gtag('event', name, eventParams);
}

/** Send a page_view event (called on navigation). */
export function trackPageView(path: string): void {
  if (!browser || !PUBLIC_GA4_ID || dev || isOptedOut() || typeof window.gtag !== 'function') {
    return;
  }
  window.gtag('event', 'page_view', {
    page_path: path,
  });
}

/** 'denied' when the browser opts out (GPC or DNT): no event is sent at all. */
export function getConsent(): 'denied' | null {
  return isOptedOut() ? 'denied' : null;
}
