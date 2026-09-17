import { describe, it, expect } from 'vitest';
import { resolveTier, type ProfileTierRow } from './tierLogic';

// resolveTier is the single source of truth both the server (quotas.ts's
// getEffectiveTier) and the client (stores/tier.ts's isPremium) build on.
// It used to be two hand-copied implementations that drifted — the client
// side didn't know about past_due or subscription_ends_at at all, so a
// cancelled-but-still-paid user saw Free/upgrade UI despite the server
// correctly granting them Premium. These tests protect the policy itself;
// the shared-module structure protects against a second copy drifting.

const future = (daysFromNow: number) => new Date(Date.now() + daysFromNow * 86_400_000).toISOString();
const past = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toISOString();

const row = (overrides: Partial<ProfileTierRow> = {}): ProfileTierRow => ({
  tier: 'free',
  trial_ends_at: null,
  subscription_status: null,
  subscription_ends_at: null,
  ...overrides,
});

describe('resolveTier', () => {
  it('no profile row → free', () => {
    expect(resolveTier(null)).toBe('free');
    expect(resolveTier(undefined)).toBe('free');
  });

  it('fresh free user → free', () => {
    expect(resolveTier(row())).toBe('free');
  });

  it('active subscription → premium', () => {
    expect(resolveTier(row({ tier: 'premium', subscription_status: 'active' }))).toBe('premium');
  });

  it('past_due (payment retry grace period) → premium', () => {
    expect(resolveTier(row({ tier: 'premium', subscription_status: 'past_due' }))).toBe('premium');
  });

  it('tier=premium but status not active/past_due → NOT premium on tier alone', () => {
    // Guards against re-introducing the original bug this branch fixed:
    // trusting the cached `tier` column without checking status.
    expect(resolveTier(row({ tier: 'premium', subscription_status: 'expired' }))).toBe('free');
  });

  it('cancelled, still within the paid period (subscription_ends_at in the future) → premium', () => {
    expect(resolveTier(row({
      subscription_status: 'cancelled',
      subscription_ends_at: future(5),
    }))).toBe('premium');
  });

  it('cancelled AND the paid period has actually ended → free', () => {
    expect(resolveTier(row({
      subscription_status: 'cancelled',
      subscription_ends_at: past(1),
    }))).toBe('free');
  });

  it('cancelled with no subscription_ends_at stored → free (nothing to prove they are still owed access)', () => {
    expect(resolveTier(row({ subscription_status: 'cancelled', subscription_ends_at: null }))).toBe('free');
  });

  it('in-progress trial → premium, regardless of stored tier/status', () => {
    expect(resolveTier(row({ trial_ends_at: future(3) }))).toBe('premium');
  });

  it('expired trial → free', () => {
    expect(resolveTier(row({ trial_ends_at: past(1) }))).toBe('free');
  });

  it('expired subscription with an expired trial on record → free', () => {
    expect(resolveTier(row({
      tier: 'premium',
      subscription_status: 'expired',
      trial_ends_at: past(30),
    }))).toBe('free');
  });
});
