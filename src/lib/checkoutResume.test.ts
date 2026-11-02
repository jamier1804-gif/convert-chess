import { describe, it, expect } from 'vitest';
import { shouldResumeCheckout, type ResumeTierState } from './checkoutResume';

// Reproduces the race behind the 2 Nov 2026 prod incident: $currentUser
// resolves before loadUserTier(uid) (src/lib/stores/tier.ts) finishes, so a
// Premium member's resumed checkout hit the server's 409 instead of showing
// their plan.

const future = (daysFromNow: number) => new Date(Date.now() + daysFromNow * 86_400_000).toISOString();
const past = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toISOString();

const USER = 'user-1';

const tier = (overrides: Partial<ResumeTierState> = {}): ResumeTierState => ({
  loaded: true,
  userId: USER,
  tier: 'free',
  trial_ends_at: null,
  subscription_status: null,
  subscription_ends_at: null,
  ...overrides,
});

describe('shouldResumeCheckout', () => {
  it('user signed in, tier store not loaded yet -> wait', () => {
    expect(shouldResumeCheckout({
      pending: 'monthly',
      userId: USER,
      tier: tier({ loaded: false, userId: null }),
    })).toBe('wait');
  });

  it('user signed in, tier loaded but still describes the signed-out guest (userId null) -> wait', () => {
    expect(shouldResumeCheckout({
      pending: 'monthly',
      userId: USER,
      tier: tier({ loaded: true, userId: null }),
    })).toBe('wait');
  });

  it('user signed in, tier loaded for a different (previous) account -> wait', () => {
    expect(shouldResumeCheckout({
      pending: 'monthly',
      userId: USER,
      tier: tier({ loaded: true, userId: 'user-0' }),
    })).toBe('wait');
  });

  it('loaded for this user and Premium via a far-future trial_ends_at -> skip', () => {
    expect(shouldResumeCheckout({
      pending: 'monthly',
      userId: USER,
      tier: tier({ trial_ends_at: future(365) }),
    })).toBe('skip');
  });

  it('loaded for this user and free -> resume with the pending variant', () => {
    expect(shouldResumeCheckout({ pending: 'monthly', userId: USER, tier: tier() })).toBe('monthly');
    expect(shouldResumeCheckout({ pending: 'yearly', userId: USER, tier: tier() })).toBe('yearly');
  });

  it('expired subscription whose trial_ends_at is in the past -> resume (not premium)', () => {
    expect(shouldResumeCheckout({
      pending: 'yearly',
      userId: USER,
      tier: tier({ tier: 'premium', subscription_status: 'expired', trial_ends_at: past(30) }),
    })).toBe('yearly');
  });

  it('invalid/missing pending value -> skip', () => {
    expect(shouldResumeCheckout({ pending: null, userId: USER, tier: tier() })).toBe('skip');
    expect(shouldResumeCheckout({ pending: 'lifetime', userId: USER, tier: tier() })).toBe('skip');
  });

  it('no signed-in user -> skip', () => {
    expect(shouldResumeCheckout({ pending: 'monthly', userId: null, tier: tier() })).toBe('skip');
  });
});
