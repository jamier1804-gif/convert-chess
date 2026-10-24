import { describe, it, expect } from 'vitest';
import { gameScanAccess, type GameScanAccessInput } from './gameScanAccess';

const input = (overrides: Partial<GameScanAccessInput> = {}): GameScanAccessInput => ({
  authLoading: false,
  signedIn: true,
  tierLoaded: true,
  isPremium: true,
  ...overrides,
});

describe('gameScanAccess', () => {
  it('auth still loading → loading, regardless of other fields', () => {
    expect(gameScanAccess(input({ authLoading: true, signedIn: false, tierLoaded: false, isPremium: false }))).toBe('loading');
  });

  it('guest (signed out, auth resolved) → locked', () => {
    expect(gameScanAccess(input({ signedIn: false, tierLoaded: false, isPremium: false }))).toBe('locked');
  });

  it('signed in but tier not loaded yet → loading, not locked (avoids flashing the lock at Premium users)', () => {
    expect(gameScanAccess(input({ tierLoaded: false, isPremium: false }))).toBe('loading');
  });

  it('signed in, tier loaded, not Premium → locked', () => {
    expect(gameScanAccess(input({ isPremium: false }))).toBe('locked');
  });

  it('signed in, tier loaded, Premium → open', () => {
    expect(gameScanAccess(input({ isPremium: true }))).toBe('open');
  });
});
