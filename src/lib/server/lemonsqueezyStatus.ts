// Lemon Squeezy subscription status → our vocabulary, and status → tier.
// Split out of the webhook's +server.ts: SvelteKit's production build
// rejects any export from a +server.ts file that isn't an HTTP method
// handler (or one of a few special names) — exporting these directly for
// webhook.test.ts to import passed type-checking and dev mode, but failed
// the real build.

// Map LS subscription status → our `subscription_status` column. We collapse
// LS's longer vocabulary into the four states the rest of the app cares about.
export function mapStatus(s: string | null | undefined): 'active' | 'past_due' | 'cancelled' | 'expired' {
  switch (s) {
    case 'on_trial':
    case 'active':              return 'active';
    case 'past_due':
    case 'unpaid':              return 'past_due';
    case 'cancelled':           return 'cancelled';
    case 'expired':
    case 'paused':
    default:                    return 'expired';
  }
}

// Effective tier — Premium for any non-expired state, free otherwise. The
// runtime tier resolver in quotas.ts double-checks this against trial dates
// so we don't need to be perfectly precise here.
export function tierFor(status: 'active' | 'past_due' | 'cancelled' | 'expired'): 'free' | 'premium' {
  return status === 'active' || status === 'past_due' ? 'premium' : 'free';
}
