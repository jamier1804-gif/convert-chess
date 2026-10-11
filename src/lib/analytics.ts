// Product analytics — first-party, Supabase-backed.
//
// Provider: this app's OWN `analytics_events` table (no third-party vendor, no
// second analytics stack). Events are
// enriched here, queued, and POSTed to /api/analytics, which stamps the
// authoritative user_id + environment and inserts with the service role.
//
// The public interface is deliberately tiny and provider-agnostic:
//     track(event, props?)   — record an event
//     identify(user)          — stitch the anonymous visitor to a user at login
// Swapping the backend later (PostHog, etc.) means changing only `flush()`.
//
// Guarantees: never throws, never blocks the UI, no-ops during SSR.

import { supabase } from './supabase';
import { env as pubEnv } from '$env/dynamic/public';
import { INTRO_SET_VERSION } from './data/introTest';
import { getAnalyticsConsent } from './consent';

const EXPERIENCE_VERSION = 'cold_open_v1';

type Props = Record<string, unknown>;

/* ─────────────────────────────── environment ──────────────────────────────
 * Dev events are tagged 'development' AND (by default) not sent to the network,
 * so local runs — which point at the same live Supabase — can't pollute
 * production metrics. Set PUBLIC_ANALYTICS_FORCE_SEND=1 to exercise the real
 * ingest pipeline from dev. Preview deploys can set PUBLIC_ANALYTICS_ENV=preview.
 */
const ENVIRONMENT: 'production' | 'preview' | 'development' = import.meta.env.DEV
  ? 'development'
  : ((pubEnv.PUBLIC_ANALYTICS_ENV as any) || 'production');

const FORCE_SEND = pubEnv.PUBLIC_ANALYTICS_FORCE_SEND === '1';
const NETWORK_ENABLED = ENVIRONMENT !== 'development' || FORCE_SEND;

/* ─────────────────────────────── identity ─────────────────────────────── */

const ANON_KEY = 'cc_anon_id';
const SESSION_KEY = 'cc_session';
const ACQ_KEY = 'cc_acq';
const SESSION_TTL_MS = 30 * 60 * 1000;

let authedUserId: string | null = null;

// Where this visit entered the site, captured when the app first loads.
// Held in memory only — nothing is stored or sent unless analytics consent
// is given — so a visitor who opts in on their second page is still
// attributed to the URL (and utm_* tags) they actually landed on.
const ENTRY = typeof window === 'undefined'
  ? { path: '', search: '', referrer: '' }
  : { path: location.pathname, search: location.search, referrer: document.referrer || '' };
const LANDED_KEY = 'cc_landed';

function uuid(): string {
  try {
    if (crypto?.randomUUID) return crypto.randomUUID();
  } catch { /* fall through */ }
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/** Exported so other modules (e.g. experiment bucketing) can key off the
 *  same stable per-browser id without duplicating the localStorage key. */
export function anonymousId(): string {
  try {
    let v = localStorage.getItem(ANON_KEY);
    if (!v) { v = uuid(); localStorage.setItem(ANON_KEY, v); }
    return v;
  } catch {
    return 'anon-unavailable';
  }
}

// Per-tab session with a 30-minute inactivity rollover (standard sessionisation).
function sessionId(): string {
  const now = Date.now();
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    let s = raw ? JSON.parse(raw) : null;
    if (!s || typeof s.id !== 'string' || now - (s.t ?? 0) > SESSION_TTL_MS) {
      s = { id: uuid(), t: now };
    } else {
      s.t = now;
    }
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
    return s.id;
  } catch {
    return 'nosession';
  }
}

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

// First-touch acquisition: capture utm_* / referrer once, then reuse. Read
// from the entry URL, not the current one, so in-site navigation before
// consent doesn't lose the campaign tags.
function acquisition(): Record<string, string> | null {
  try {
    const cached = localStorage.getItem(ACQ_KEY);
    if (cached) return JSON.parse(cached);
    const acq: Record<string, string> = utmFromSearch(ENTRY.search);
    if (ENTRY.referrer) acq.referrer = ENTRY.referrer.slice(0, 256);
    if (Object.keys(acq).length === 0) return null;
    localStorage.setItem(ACQ_KEY, JSON.stringify(acq));
    return acq;
  } catch {
    return null;
  }
}

function deviceCategory(): 'mobile' | 'tablet' | 'desktop' {
  try {
    const ua = navigator.userAgent || '';
    if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return 'tablet';
    if (/Mobi|iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua)) return 'mobile';
    return 'desktop';
  } catch {
    return 'desktop';
  }
}

/* ─────────────────────────────── transport ────────────────────────────── */

type Enriched = Record<string, unknown>;

const queue: Enriched[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let listenersBound = false;

if (typeof window !== 'undefined') {
  window.addEventListener('cc:analytics-withdrawn', () => {
    queue.length = 0;
    if (flushTimer) clearTimeout(flushTimer);
    flushTimer = null;
  });
}

function scheduleFlush() {
  if (queue.length >= 10) { void flush(); return; }
  if (flushTimer) return;
  flushTimer = setTimeout(() => { flushTimer = null; void flush(); }, 900);
}

async function flush(): Promise<void> {
  // Consent can be withdrawn after an event is queued but before its timer or
  // pagehide flush fires. In that case discard the queue immediately.
  if (getAnalyticsConsent() !== 'accepted') {
    queue.length = 0;
    return;
  }
  if (!NETWORK_ENABLED || queue.length === 0) return;
  const batch = queue.splice(0, queue.length);
  try {
    // Attach the Supabase JWT (if signed in) so the server can stamp user_id.
    let token: string | undefined;
    try {
      const { data } = await supabase.auth.getSession();
      token = data.session?.access_token;
    } catch { /* anonymous */ }

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    await fetch('/api/analytics', {
      method: 'POST',
      headers,
      body: JSON.stringify({ events: batch }),
      keepalive: true, // survive page unload for small payloads
    });
  } catch {
    // Best-effort: drop this batch rather than risk duplicate/infinite retries.
  }
}

function bindUnloadFlush() {
  if (listenersBound || typeof window === 'undefined') return;
  listenersBound = true;
  const onHide = () => { if (document.visibilityState === 'hidden') void flush(); };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', () => void flush());
}

/* ─────────────────────────────── public API ───────────────────────────── */

export function track(event: string, props: Props = {}): void {
  if (typeof window === 'undefined') return; // SSR no-op
  // No consent recorded yet, or declined: don't create the persistent
  // anonymous_id, don't enrich, don't queue, don't send. This is the ONLY
  // gate — nothing above this point in the file runs for an unconsenting
  // visitor. See $lib/consent.ts.
  if (getAnalyticsConsent() !== 'accepted') return;
  try {
    const enriched: Enriched = {
      event,
      anonymous_id: anonymousId(),
      session_id: sessionId(),
      user_id: authedUserId, // optimistic; server overwrites from token authoritatively
      environment: ENVIRONMENT,
      experience_version: EXPERIENCE_VERSION,
      intro_set_version: INTRO_SET_VERSION,
      path: location.pathname,
      referrer: document.referrer || null,
      acquisition: acquisition(),
      device: deviceCategory(),
      client_ts: new Date().toISOString(),
      props,
    };

    // Local inspection (works in every environment, including dev): an
    // in-page list + a session ring buffer + a dev console line. Deliberately
    // NOT window.dataLayer, which is Google Analytics' queue — these events
    // carry ids that must never reach Google.
    try {
      const w = window as unknown as { __ccAnalyticsEvents?: unknown[] };
      w.__ccAnalyticsEvents = w.__ccAnalyticsEvents || [];
      w.__ccAnalyticsEvents.push(enriched);
      if (w.__ccAnalyticsEvents.length > 100) w.__ccAnalyticsEvents.splice(0, w.__ccAnalyticsEvents.length - 100);
      const buf: unknown[] = JSON.parse(sessionStorage.getItem('cc-analytics-debug') || '[]');
      buf.push(enriched);
      if (buf.length > 100) buf.splice(0, buf.length - 100);
      sessionStorage.setItem('cc-analytics-debug', JSON.stringify(buf));
    } catch { /* storage disabled — ignore */ }
    if (import.meta.env.DEV) console.debug('[analytics]', event, props);

    // Network ingest (skipped in dev unless PUBLIC_ANALYTICS_FORCE_SEND=1).
    bindUnloadFlush();
    queue.push(enriched);
    scheduleFlush();
  } catch {
    // analytics must never throw
  }
}

// Stitch the anonymous visitor to an authenticated user. Called on sign-in.
// The anonymous_id is intentionally NOT rotated, so pre- and post-login events
// share it; the `identity_stitched` row (anonymous_id + server-stamped user_id)
// records the link explicitly.
export function identify(user: { id: string } | null | undefined): void {
  if (!user?.id) return;
  authedUserId = user.id;
  track('identity_stitched', { linked_user_id: user.id });
}

/**
 * Records where this visit entered the site — any page, not just the
 * homepage — once per browser session. Called on app start and again when
 * analytics consent is given, so a visitor who opts in mid-visit still gets
 * their entry page and campaign tags. No-op without consent.
 */
export function trackLanding(): void {
  if (typeof window === 'undefined' || getAnalyticsConsent() !== 'accepted') return;
  try {
    if (sessionStorage.getItem(LANDED_KEY)) return;
    sessionStorage.setItem(LANDED_KEY, '1');
  } catch { /* no session storage: still record it once for this page load */ }
  let referrerHost: string | null = null;
  try { referrerHost = ENTRY.referrer ? new URL(ENTRY.referrer).hostname : null; } catch { /* malformed */ }
  track('landing_page_view', {
    landing_path: ENTRY.path,
    utm: utmFromSearch(ENTRY.search),
    referrer_host: referrerHost,
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('cc:analytics-granted', () => trackLanding());
}
