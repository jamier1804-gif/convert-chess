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

import { building, dev } from '$app/environment';
import { SENTRY_DSN } from '$env/static/private';
import { handleErrorWithSentry, sentryHandle } from '@sentry/sveltekit';
import * as Sentry from '@sentry/sveltekit';
import { sequence } from '@sveltejs/kit/hooks';
import type { Handle, ServerInit } from '@sveltejs/kit';
import { warmMaia } from '$lib/server/maia';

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

// Only chain Sentry's request handler when Sentry actually initialised —
// otherwise `sentryHandle()` would wrap every request with a no-op span
// that wastes a tick and can fight with Vite's dev-time module wiring.
export const handle = sentryActive
  ? sequence(sentryHandle(), securityHeaders)
  : securityHeaders;

// `handleErrorWithSentry` falls through to SvelteKit's default reporter
// when no client is configured, so it's safe to export unconditionally.
export const handleError = handleErrorWithSentry();

// Load the Maia model at startup, in the background, so no player's move
// waits for it. Not while building: there's nothing to serve.
export const init: ServerInit = () => {
  if (!building) warmMaia();
};
