// Sentry client-side error capture. No-ops in development and when
// PUBLIC_SENTRY_DSN is unset, so the integration is safe to ship before
// you've created the Sentry project.
//
// Add your DSN to .env as:
//   PUBLIC_SENTRY_DSN=https://<key>@<id>.ingest.sentry.io/<project>

import { dev } from '$app/environment';
import { PUBLIC_SENTRY_DSN } from '$env/static/public';
import { handleErrorWithSentry } from '@sentry/sveltekit';
import * as Sentry from '@sentry/sveltekit';

if (PUBLIC_SENTRY_DSN && !dev) {
  Sentry.init({
    dsn: PUBLIC_SENTRY_DSN,
    // Deliberately no Session Replay. Basic crash reports are enough to keep
    // the service reliable without recording a visitor's interactions.
  });
}

// Replaces SvelteKit's default unhandled-error reporter so client errors land
// in Sentry. Falls through to the default behaviour if the DSN is missing.
export const handleError = handleErrorWithSentry();
