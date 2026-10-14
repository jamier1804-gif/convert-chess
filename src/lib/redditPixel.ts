// Reddit Pixel, loaded only after the visitor explicitly turns analytics on.
//
// The integration is deliberately identifier-light: ConvertChess sends no
// email, phone number, Supabase user id or Reddit advanced-matching fields.
// Verified trials and payments are reported separately by googleConversions.ts
// after the app reads its own Lemon Squeezy billing records.

import { env } from '$env/dynamic/public';
import { getAnalyticsConsent } from './consent';

type RedditEvent =
  | 'PageVisit'
  | 'ViewContent'
  | 'Purchase'
  | 'SignUp'
  | 'Custom';

type RedditPixelFn = {
  (...args: unknown[]): void;
  sendEvent?: (...args: unknown[]) => void;
  callQueue?: IArguments[];
};

type RedditWindow = Window & { rdt?: RedditPixelFn };

let loaded = false;
let lastPage = '';

/** Never let an auth callback secret become part of a third-party event URL. */
export function hasSensitiveAuthData(search: string, hash: string): boolean {
  if (hash) return true;
  const sensitive = new Set([
    'code', 'token', 'access_token', 'refresh_token', 'id_token',
    'email', 'error', 'error_code', 'error_description',
  ]);
  return [...new URLSearchParams(search).keys()].some((key) => sensitive.has(key.toLowerCase()));
}

/** Reddit currently issues ids such as t2_xxxxxxxxxxx and a2_xxxxxxxxxxx. */
export function validRedditPixelId(value: string | undefined | null): boolean {
  return typeof value === 'string' && /^[at]2_[A-Za-z0-9]{11,}$/.test(value.trim());
}

function pixelId(): string | null {
  const value = env.PUBLIC_REDDIT_PIXEL_ID?.trim();
  return validRedditPixelId(value) ? value! : null;
}

function ensureLoaded(): RedditPixelFn | null {
  if (typeof window === 'undefined' || import.meta.env.DEV) return null;
  if (getAnalyticsConsent() !== 'accepted') return null;
  if (hasSensitiveAuthData(location.search, location.hash)) return null;
  const id = pixelId();
  if (!id) return null;

  const w = window as unknown as RedditWindow;
  if (!w.rdt) {
    const queued: RedditPixelFn = function redditPixelQueue() {
      if (queued.sendEvent) queued.sendEvent.apply(queued, arguments as unknown as []);
      else queued.callQueue!.push(arguments);
    };
    queued.callQueue = [];
    w.rdt = queued;
  }

  if (!loaded) {
    loaded = true;
    w.rdt('init', id);
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.redditstatic.com/ads/pixel.js?pixel_id=${encodeURIComponent(id)}`;
    document.head.appendChild(script);
  }
  return w.rdt;
}

/** One PageVisit per client-side URL, including the initial destination. */
export function trackRedditPageVisit(): boolean {
  const rdt = ensureLoaded();
  if (!rdt) return false;
  const page = `${location.pathname}${location.search}`;
  if (page === lastPage) return false;
  lastPage = page;
  rdt('track', 'PageVisit');
  return true;
}

/** Send a consented Reddit event. Callers must not include personal data. */
export function trackRedditEvent(event: RedditEvent, metadata?: Record<string, unknown>): boolean {
  const rdt = ensureLoaded();
  if (!rdt) return false;
  if (metadata) rdt('track', event, metadata);
  else rdt('track', event);
  return true;
}

/** Install consent listeners once from the root layout. */
export function initRedditPixel(): () => void {
  if (typeof window === 'undefined') return () => {};
  const onGranted = () => { lastPage = ''; trackRedditPageVisit(); };
  const onWithdrawn = () => { lastPage = ''; };
  if (getAnalyticsConsent() === 'accepted') trackRedditPageVisit();
  window.addEventListener('cc:analytics-granted', onGranted);
  window.addEventListener('cc:analytics-withdrawn', onWithdrawn);
  return () => {
    window.removeEventListener('cc:analytics-granted', onGranted);
    window.removeEventListener('cc:analytics-withdrawn', onWithdrawn);
  };
}
