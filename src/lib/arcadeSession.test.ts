import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/supabase', () => ({
  supabase: { auth: { getSession: vi.fn(async () => ({ data: { session: null } })) } },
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

const { requestArcadeRun, markArcadeRunPlayed, getGuestRunsRemaining, guestDailyLimit } = await import('./arcadeSession');
const { supabase } = await import('$lib/supabase');
const { authedFetch } = await import('$lib/authedFetch');

describe('guest arcade allowance', () => {
  beforeEach(() => {
    store.clear();
    vi.mocked(supabase.auth.getSession).mockReset();
    vi.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: null } } as any);
    vi.mocked(authedFetch).mockReset();
  });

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
    // Safe or Blunder gets five played runs; repeat marks within a run count once.
    for (let i = 0; i < 5; i++) {
      expect((await requestArcadeRun('safe-or-blunder', {}, { chargeOnPlay: true })).allowed).toBe(true);
      await markArcadeRunPlayed('safe-or-blunder');
      await markArcadeRunPlayed('safe-or-blunder');
    }
    expect((await requestArcadeRun('safe-or-blunder', {}, { chargeOnPlay: true })).allowed).toBe(false);
  });

  it('gives Safe or Blunder five runs and other games three', async () => {
    expect(guestDailyLimit('safe-or-blunder')).toBe(5);
    expect(guestDailyLimit('convert-it')).toBe(3);
  });

  it('still charges at start for modes that do not opt in', async () => {
    for (let i = 0; i < 3; i++) expect((await requestArcadeRun('mate-rush')).allowed).toBe(true);
    expect((await requestArcadeRun('mate-rush')).allowed).toBe(false);
  });
});


describe('signed-in deferred arcade allowance', () => {
  beforeEach(() => {
    store.clear();
    vi.mocked(supabase.auth.getSession).mockReset();
    vi.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: { access_token: 'signed-in' } } } as any);
    vi.mocked(authedFetch).mockReset();
  });

  it('checks quota at Start but only charges and issues a token at the first answer', async () => {
    vi.mocked(authedFetch)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ allowed: true, deferred: true }) } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ token: 'real-session-token' }) } as Response);

    const run = await requestArcadeRun('safe-or-blunder', {}, { chargeOnPlay: true });
    expect(run).toEqual({ allowed: true, token: null, access: 'authenticated' });
    expect(authedFetch).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(vi.mocked(authedFetch).mock.calls[0][1]?.body))).toEqual({ mode: 'safe-or-blunder', preflight: true });

    // Simply closing the page now would have spent zero runs.
    const firstAnswer = await markArcadeRunPlayed('safe-or-blunder');
    expect(firstAnswer).toEqual({ allowed: true, token: 'real-session-token', access: 'authenticated' });
    expect(authedFetch).toHaveBeenCalledTimes(2);
    expect(JSON.parse(String(vi.mocked(authedFetch).mock.calls[1][1]?.body))).toEqual({ mode: 'safe-or-blunder' });

    await markArcadeRunPlayed('safe-or-blunder');
    expect(authedFetch).toHaveBeenCalledTimes(2);
  });

  it('does not silently allow an answer if the last available run was spent in another tab', async () => {
    vi.mocked(authedFetch)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ allowed: true, deferred: true }) } as Response)
      .mockResolvedValueOnce({ ok: false, status: 429 } as Response);

    expect((await requestArcadeRun('safe-or-blunder', {}, { chargeOnPlay: true })).allowed).toBe(true);
    const firstAnswer = await markArcadeRunPlayed('safe-or-blunder');
    expect(firstAnswer.allowed).toBe(false);
    expect(firstAnswer.token).toBeNull();
  });

  it('shows remaining guest runs based on the UTC day and per-mode counter', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: null } } as any);
    expect(getGuestRunsRemaining('convert-it')).toBe(3);
    expect((await requestArcadeRun('convert-it', {}, { chargeOnPlay: true })).allowed).toBe(true);
    expect(getGuestRunsRemaining('convert-it')).toBe(3);
    await markArcadeRunPlayed('convert-it');
    expect(getGuestRunsRemaining('convert-it')).toBe(2);
  });
});
