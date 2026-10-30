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

/** Returns true if the user has opted out of analytics via GPC, DNT, or localStorage. */
function isOptedOut(): boolean {
  if (!browser) return true;
  try {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    return (
      nav.globalPrivacyControl === true ||
      nav.doNotTrack === '1' ||
      localStorage.getItem('cc_analytics_consent') === 'declined'
    );
  } catch {
    return false;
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

  // Set defaults and config before loading the script
  window.gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    wait_for_update: 500,
  });
  window.gtag('js', new Date());

  // A returning visitor who already granted consent shouldn't have to
  // re-accept the banner every session.
  try {
    if (localStorage.getItem('cc_analytics_consent') === 'granted') {
      window.gtag('consent', 'update', {
        analytics_storage: 'granted',
        ad_storage: 'granted',
        ad_user_data: 'granted',
        ad_personalization: 'granted',
      });
    }
  } catch {
    /* optional browser storage */
  }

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

/** Grant or deny consent and persist to localStorage. */
export function grantConsent(granted: boolean): void {
  if (!browser) return;
  try {
    localStorage.setItem('cc_analytics_consent', granted ? 'granted' : 'declined');
  } catch {
    /* optional browser storage */
  }
  if (typeof window.gtag === 'function') {
    window.gtag('consent', 'update', {
      analytics_storage: granted ? 'granted' : 'denied',
      ad_storage: granted ? 'granted' : 'denied',
      ad_user_data: granted ? 'granted' : 'denied',
      ad_personalization: granted ? 'granted' : 'denied',
    });
  }
}

/** Return the current consent state: 'granted', 'denied', or null (not set). */
export function getConsent(): 'granted' | 'denied' | null {
  if (!browser) return null;
  try {
    const stored = localStorage.getItem('cc_analytics_consent');
    if (stored === 'granted') return 'granted';
    if (stored === 'declined') return 'denied';
  } catch {
    /* optional browser storage */
  }
  // Check GPC/DNT
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (nav.globalPrivacyControl === true || nav.doNotTrack === '1') {
    return 'denied';
  }
  return null; // Not yet set
}
