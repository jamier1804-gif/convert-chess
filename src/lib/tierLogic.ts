// Shared, environment-agnostic tier-resolution logic — importable from both
// server code ($lib/server/quotas.ts) and client code ($lib/stores/tier.ts).
//
// This split exists BECAUSE of a real bug (caught by a 2026-09-17 audit):
// the client-side tier store had its own hand-copied version of this
// branching that drifted from the server's — it didn't know about
// subscription_ends_at at all, so a cancelled-but-still-paid-through user
// (server correctly grants Premium) would see Free/upgrade UI. A single
// shared implementation makes that class of bug structurally impossible
// instead of relying on remembering to keep two copies in sync.
//
// Must have zero SvelteKit env imports ($env/static/private etc.) — those
// are server-only and would break the client bundle.

export type Tier = 'free' | 'premium';

export interface ProfileTierRow {
  tier:                  Tier | null;
  trial_ends_at:         string | null;
  subscription_status:   string | null;
  subscription_ends_at:  string | null;
}

export function resolveTier(data: ProfileTierRow | null | undefined): Tier {
  if (!data) return 'free';

  // Active or past-due (payment retry grace period) subscription.
  if (data.tier === 'premium' &&
      (data.subscription_status === 'active' || data.subscription_status === 'past_due')) {
    return 'premium';
  }

  // Cancelled, but Lemon Squeezy's `ends_at` means they already paid
  // through this date — keep Premium until then without waiting on a
  // cron sweeper, the same way trial expiry is checked below.
  if (data.subscription_status === 'cancelled' &&
      data.subscription_ends_at && Date.parse(data.subscription_ends_at) > Date.now()) {
    return 'premium';
  }

  // Trial in progress (regardless of stored tier).
  if (data.trial_ends_at && Date.parse(data.trial_ends_at) > Date.now()) return 'premium';

  return 'free';
}
