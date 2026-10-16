// Sentry server-side error capture + request tracing. Env-gated so the
// integration stays dormant until you set SENTRY_DSN in .env, and skipped
// entirely in dev to keep local logs clean.
//
// Also sets response security headers on every request. CSP itself is
// handled separately by SvelteKit's own `kit.csp` config (svelte.config.js)
// — it needs to inject a matching nonce into its own hydration <script>, so
// hand-rolling that one header here would fight it. The rest (HSTS,
// X-Content-Type-Options, Referrer-Policy, X-Frame-Options) have no such
// coupling and are set here.

import { dev } from '$app/environment';
import { SENTRY_DSN } from '$env/static/private';
import { handleErrorWithSentry, sentryHandle } from '@sentry/sveltekit';
import * as Sentry from '@sentry/sveltekit';
import { sequence } from '@sveltejs/kit/hooks';
import type { Handle } from '@sveltejs/kit';
import { isLevelsPath, isReportPath } from '$lib/flags';
import { levelsEnabled, reportEnabled } from '$lib/server/flags';

const sentryActive = !!SENTRY_DSN && !dev;

if (sentryActive) {
  Sentry.init({
    dsn: SENTRY_DSN,
    tracesSampleRate: 0.1, // 10% of requests are traced
  });
}

const securityHeaders: Handle = async ({ event, resolve }) => {
  const response = await resolve(event);
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // HSTS is a no-op (per spec, browsers ignore it) unless the response was
  // actually served over HTTPS, so it's safe to always send — but skip it
  // in dev, where local http:// origins shouldn't get pinned to https ever.
  if (!dev) {
    response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  }
  return response;
};

// Feature-flagged endpoints 404 while their flag is off. The code and data
// stay in place so a flag flip on Render brings them back. Flagged *pages*
// gate in their own load functions instead, so they get the site's normal
// error page rather than the bare fallback a hook would produce.
const featureFlags: Handle = async ({ event, resolve }) => {
  const { pathname } = event.url;
  // `__data.json` is a page's own load request, so the page gate handles it.
  const endpoint =
    pathname.startsWith('/api/') || (/\.[a-z0-9]+$/i.test(pathname) && !pathname.endsWith('/__data.json'));
  if (endpoint) {
    const off = (isReportPath(pathname) && !reportEnabled()) || (isLevelsPath(pathname) && !levelsEnabled());
    if (off) return new Response(JSON.stringify({ error: 'not_found' }), { status: 404, headers: { 'content-type': 'application/json' } });
  }
  return resolve(event);
};

// Only chain Sentry's request handler when Sentry actually initialised —
// otherwise `sentryHandle()` would wrap every request with a no-op span
// that wastes a tick and can fight with Vite's dev-time module wiring.
export const handle = sentryActive
  ? sequence(sentryHandle(), securityHeaders, featureFlags)
  : sequence(securityHeaders, featureFlags);

// `handleErrorWithSentry` falls through to SvelteKit's default reporter
// when no client is configured, so it's safe to export unconditionally.
export const handleError = handleErrorWithSentry();
