import { describe, it, expect } from 'vitest';
import { mapStatus, tierFor } from '$lib/server/lemonsqueezyStatus';

// mapStatus/tierFor implement the entitlement policy for every subscription
// webhook event — worth covering directly since a wrong mapping here (e.g.
// treating 'paused' as still-billing) silently mis-grants or mis-revokes
// Premium for real subscribers.

describe('mapStatus', () => {
  it('maps LS statuses to our 4-state vocabulary', () => {
    expect(mapStatus('on_trial')).toBe('active');
    expect(mapStatus('active')).toBe('active');
    expect(mapStatus('past_due')).toBe('past_due');
    expect(mapStatus('unpaid')).toBe('past_due');
    expect(mapStatus('cancelled')).toBe('cancelled');
    expect(mapStatus('expired')).toBe('expired');
    expect(mapStatus('paused')).toBe('expired');
  });

  it('falls back to expired for anything unrecognized (fail closed, not open)', () => {
    expect(mapStatus('some_new_ls_status_we_dont_know_about')).toBe('expired');
    expect(mapStatus(null)).toBe('expired');
    expect(mapStatus(undefined)).toBe('expired');
  });
});

describe('tierFor', () => {
  it('active and past_due grant premium', () => {
    expect(tierFor('active')).toBe('premium');
    expect(tierFor('past_due')).toBe('premium');
  });

  it('cancelled and expired are free (subscription_ends_at grace period is handled separately, by the caller)', () => {
    expect(tierFor('cancelled')).toBe('free');
    expect(tierFor('expired')).toBe('free');
  });
});
