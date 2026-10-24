import { describe, it, expect } from 'vitest';
import { profileScanState, type ProfileScanStateInput } from './profileScanState';

const input = (overrides: Partial<ProfileScanStateInput> = {}): ProfileScanStateInput => ({
  authLoading: false,
  signedIn: true,
  tierLoaded: true,
  isPremium: false,
  myGamesLoaded: true,
  canScan: true,
  hasSample: false,
  ...overrides,
});

describe('profileScanState', () => {
  it('auth still loading → loading, regardless of other fields', () => {
    expect(profileScanState(input({
      authLoading: true, signedIn: false, tierLoaded: false, isPremium: true, myGamesLoaded: false, canScan: true, hasSample: true,
    }))).toBe('loading');
  });

  it('guest (signed out, auth resolved) → guest', () => {
    expect(profileScanState(input({ signedIn: false, tierLoaded: false, myGamesLoaded: false, canScan: false }))).toBe('guest');
  });

  it('signed in but tier not loaded yet → loading', () => {
    expect(profileScanState(input({ tierLoaded: false, myGamesLoaded: false }))).toBe('loading');
  });

  it('Premium wins even if tier just loaded and my-games state has not → premium', () => {
    expect(profileScanState(input({ isPremium: true, myGamesLoaded: false }))).toBe('premium');
  });

  it('Premium wins even if a Free sample exists from before an upgrade → premium', () => {
    expect(profileScanState(input({ isPremium: true, hasSample: true, canScan: false }))).toBe('premium');
  });

  it('Free, tier loaded, my-games state not loaded yet → loading', () => {
    expect(profileScanState(input({ myGamesLoaded: false }))).toBe('loading');
  });

  it('Free, canScan true, no sample yet → free-get-sample', () => {
    expect(profileScanState(input({ canScan: true, hasSample: false }))).toBe('free-get-sample');
  });

  it('Free with a linked account that found 0 positions → free-get-sample (not free-used)', () => {
    // canScan stays true until a sample is actually claimed, even if a scan already ran and found nothing.
    expect(profileScanState(input({ canScan: true, hasSample: false }))).toBe('free-get-sample');
  });

  it('Free, has a sample position → free-has-sample', () => {
    expect(profileScanState(input({ canScan: false, hasSample: true }))).toBe('free-has-sample');
  });

  it('Free, has a sample position, canScan also true → free-has-sample (sample takes priority)', () => {
    expect(profileScanState(input({ canScan: true, hasSample: true }))).toBe('free-has-sample');
  });

  it('Free, canScan false, no sample (e.g. disconnected after claiming) → free-used', () => {
    expect(profileScanState(input({ canScan: false, hasSample: false }))).toBe('free-used');
  });
});
