// Sentry server-side error capture + request tracing. Env-gated so the
// integration stays dormant until you set SENTRY_DSN in .env, and skipped
// entirely in dev to keep local logs clean.

import { dev } from '$app/environment';
import { SENTRY_DSN } from '$env/static/private';
import { handleErrorWithSentry, sentryHandle } from '@sentry/sveltekit';
import * as Sentry from '@sentry/sveltekit';
import { sequence } from '@sveltejs/kit/hooks';
import type { Handle } from '@sveltejs/kit';

const sentryActive = !!SENTRY_DSN && !dev;

if (sentryActive) {
  Sentry.init({
    dsn: SENTRY_DSN,
    tracesSampleRate: 0.1, // 10% of requests are traced
  });
}

// Only chain Sentry's request handler when Sentry actually initialised —
// otherwise `sentryHandle()` would wrap every request with a no-op span
// that wastes a tick and can fight with Vite's dev-time module wiring.
const passthrough: Handle = ({ event, resolve }) => resolve(event);
export const handle = sentryActive ? sequence(sentryHandle()) : passthrough;

// `handleErrorWithSentry` falls through to SvelteKit's default reporter
// when no client is configured, so it's safe to export unconditionally.
export const handleError = handleErrorWithSentry();
