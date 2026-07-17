// Sentry client-side error capture. No-ops in development and when
// PUBLIC_SENTRY_DSN is unset, so the integration is safe to ship before
// you've created the Sentry project.
//
// Add your DSN to .env as:
//   PUBLIC_SENTRY_DSN=https://<key>@<id>.ingest.sentry.io/<project>

import { dev } from '$app/environment';
import { PUBLIC_SENTRY_DSN } from '$env/static/public';
import { handleErrorWithSentry, replayIntegration } from '@sentry/sveltekit';
import * as Sentry from '@sentry/sveltekit';

if (PUBLIC_SENTRY_DSN && !dev) {
  Sentry.init({
    dsn: PUBLIC_SENTRY_DSN,
    // Capture 10% of normal sessions and 100% of sessions that hit an error.
    // The free plan ships 50 replays/month; tune down if you blow through it.
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
    integrations: [replayIntegration()],
  });
}

// Replaces SvelteKit's default unhandled-error reporter so client errors land
// in Sentry. Falls through to the default behaviour if the DSN is missing.
export const handleError = handleErrorWithSentry();
