// GA4 funnel conversions are best-effort and only sent after the visitor has
// explicitly opted into analytics. Payments/trials are based on authenticated
// Lemon Squeezy billing records — NEVER a checkout click or success URL.
//
// Note: this browser-based approach can't report a payment while the buyer is
// away from ConvertChess (e.g. a trial converts 7 days later). It will report
// that verified payment on the next consented signed-in visit.
import type { User } from '@supabase/supabase-js';
import { currentUser } from '$lib/stores/auth';
import { authedFetch } from '$lib/authedFetch';
import { getAnalyticsConsent } from '$lib/consent';
import { trackGA4Conversion } from '$lib/googleAnalytics';
import { trackRedditEvent } from '$lib/redditPixel';
import { isRecentSignup, type GA4BillingConversion } from '$lib/ga4ConversionRules';

const REPORTED_PREFIX = 'cc_ga4_conversion:';
const REDDIT_REPORTED_PREFIX = 'cc_reddit_conversion:';
const MIN_SYNC_INTERVAL_MS = 60_000;
const CHECKOUT_RETRIES_MS = [2_000, 5_000, 12_000, 25_000];
const reportedInMemory = new Set<string>();

function reportOnce(key: string, name: 'sign_up' | 'start_trial' | 'purchase', params: Record<string, unknown>): void {
  if (getAnalyticsConsent() !== 'accepted') return;
  const storageKey = REPORTED_PREFIX + key;
  if (reportedInMemory.has(storageKey)) return;
  try { if (localStorage.getItem(storageKey)) return; } catch { /* memory-only fallback */ }
  if (!trackGA4Conversion(name, params)) return;
  reportedInMemory.add(storageKey);
  // This only stores a local deduplication marker, not a Google tracking ID.
  // It is never included in a request to Google.
  try { localStorage.setItem(storageKey, '1'); } catch { /* memory-only fallback */ }
}

function reportRedditOnce(key: string, event: 'SignUp' | 'Purchase' | 'Custom', params?: Record<string, unknown>): void {
  if (getAnalyticsConsent() !== 'accepted') return;
  const storageKey = REDDIT_REPORTED_PREFIX + key;
  if (reportedInMemory.has(storageKey)) return;
  try { if (localStorage.getItem(storageKey)) return; } catch { /* memory-only fallback */ }
  if (!trackRedditEvent(event, params)) return;
  reportedInMemory.add(storageKey);
  try { localStorage.setItem(storageKey, '1'); } catch { /* memory-only fallback */ }
}

function reportRecentSignUp(user: User): void {
  if (!isRecentSignup(user.created_at)) return;
  const rawProvider = user.app_metadata?.provider;
  const method = rawProvider === 'google' ? 'Google' : rawProvider === 'email' ? 'Email' : 'Other';
  reportOnce(`signup:${user.id}`, 'sign_up', { method });
  reportRedditOnce(`signup:${user.id}`, 'SignUp');
}

function reportBillingEvent(event: GA4BillingConversion): void {
  if (event.name === 'start_trial') {
    reportOnce(`billing:${event.event_key}`, 'start_trial', { plan: 'ConvertChess Premium' });
    reportRedditOnce(`billing:${event.event_key}`, 'Custom', {
      customEventName: 'StartTrial',
      conversionId: event.event_key,
    });
    return;
  }
  reportOnce(`billing:${event.event_key}`, 'purchase', {
    transaction_id: event.transaction_id,
    currency: event.currency,
    value: event.value,
    items: [{
      item_id: 'convertchess_premium',
      item_name: 'ConvertChess Premium',
      price: event.value,
      quantity: 1,
    }],
  });
  reportRedditOnce(`billing:${event.event_key}`, 'Purchase', {
    conversionId: event.transaction_id,
    currency: event.currency,
    value: event.value,
  });
}

/** Install once from the root layout, after initGoogleAnalytics(). */
export function initGA4Conversions(): () => void {
  if (typeof window === 'undefined') return () => {};

  let disposed = false;
  let activeUser: User | null = null;
  let lastUserId: string | null = null;
  let lastSyncAt = 0;
  const timers: Array<ReturnType<typeof setTimeout>> = [];

  async function sync(force = false): Promise<void> {
    const user = activeUser;
    if (disposed || !user || getAnalyticsConsent() !== 'accepted') return;
    reportRecentSignUp(user);

    if (!force && Date.now() - lastSyncAt < MIN_SYNC_INTERVAL_MS) return;
    lastSyncAt = Date.now();
    try {
      // authedFetch attaches Supabase's verified access token; server ignores
      // any client-provided user_id and queries billing only for that account.
      const res = await authedFetch('/api/analytics/conversions', { cache: 'no-store' });
      if (!res.ok) { lastSyncAt = 0; return; }
      const payload = await res.json() as { events?: GA4BillingConversion[] };
      if (disposed || getAnalyticsConsent() !== 'accepted' || activeUser?.id !== user.id) return;
      for (const event of payload.events ?? []) {
        if (event.name === 'start_trial' || event.name === 'purchase') reportBillingEvent(event);
      }
    } catch {
      // Never block gameplay or signup because optional analytics failed.
      lastSyncAt = 0;
    }
  }

  const unsubscribe = currentUser.subscribe((user) => {
    activeUser = user ?? null;
    const id = user?.id ?? null;
    if (id !== lastUserId) {
      lastUserId = id;
      lastSyncAt = 0;
      if (user) void sync();
    }
  });

  const onConsent = () => { void sync(true); };
  const onReturn = () => { if (document.visibilityState === 'visible') void sync(); };
  window.addEventListener('cc:analytics-granted', onConsent);
  window.addEventListener('focus', onReturn);
  document.addEventListener('visibilitychange', onReturn);

  // The hosted checkout can redirect before the verified webhook has arrived.
  // Recheck a few times ONLY after a return from checkout, never infer success
  // from ?welcome=premium itself. Only backend receipts trigger GA4 events.
  if (location.pathname === '/profile' && new URLSearchParams(location.search).get('welcome') === 'premium') {
    for (const delay of CHECKOUT_RETRIES_MS) {
      timers.push(setTimeout(() => { void sync(true); }, delay));
    }
  }

  return () => {
    disposed = true;
    unsubscribe();
    window.removeEventListener('cc:analytics-granted', onConsent);
    window.removeEventListener('focus', onReturn);
    document.removeEventListener('visibilitychange', onReturn);
    for (const timer of timers) clearTimeout(timer);
  };
}
