import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/supabase', () => ({
  supabase: { auth: { getSession: async () => ({ data: { session: null } }) } },
}));
vi.mock('$lib/authedFetch', () => ({ authedFetch: vi.fn() }));
vi.mock('$lib/stores/auth', () => ({ continueAsGuest: vi.fn(), showSignInModal: vi.fn() }));
vi.mock('$lib/analytics', () => ({ track: vi.fn() }));

const store = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, v); },
  removeItem: (k: string) => { store.delete(k); },
});

const { requestArcadeRun, markArcadeRunPlayed } = await import('./arcadeSession');

describe('guest arcade allowance', () => {
  beforeEach(() => store.clear());

  it('does not charge a free run (first-visit check-up)', async () => {
    for (let i = 0; i < 5; i++) {
      expect((await requestArcadeRun('safe-or-blunder', {}, { free: true })).allowed).toBe(true);
      markArcadeRunPlayed('safe-or-blunder');
    }
    expect((await requestArcadeRun('safe-or-blunder', {}, { chargeOnPlay: true })).allowed).toBe(true);
  });

  it('only charges a chargeOnPlay run once it is played', async () => {
    // Abandoned starts (reloads, bounces) cost nothing.
    for (let i = 0; i < 5; i++) {
      expect((await requestArcadeRun('safe-or-blunder', {}, { chargeOnPlay: true })).allowed).toBe(true);
    }
    // Three played runs use the allowance; repeat marks within a run count once.
    for (let i = 0; i < 3; i++) {
      expect((await requestArcadeRun('safe-or-blunder', {}, { chargeOnPlay: true })).allowed).toBe(true);
      markArcadeRunPlayed('safe-or-blunder');
      markArcadeRunPlayed('safe-or-blunder');
    }
    expect((await requestArcadeRun('safe-or-blunder', {}, { chargeOnPlay: true })).allowed).toBe(false);
  });

  it('still charges at start for modes that do not opt in', async () => {
    for (let i = 0; i < 3; i++) expect((await requestArcadeRun('mate-rush')).allowed).toBe(true);
    expect((await requestArcadeRun('mate-rush')).allowed).toBe(false);
  });
});
