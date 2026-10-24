import { beforeEach, describe, expect, it, vi } from 'vitest';

// /api/public-scan is Premium-only (scanning your own games moved off the
// free pricing page and onto the profile page). This locks in that the
// entitlement check happens before any scan work or rate-limit increment:
// a guest never costs a rate-limit slot, and a signed-in Free user never
// triggers createPublicScan.

const state = vi.hoisted(() => ({
  user: null as { id: string; email: string | null } | null,
  tier: 'free' as 'free' | 'premium',
  createPublicScan: vi.fn(),
}));

vi.mock('$lib/server/auth', () => ({
  getUserFromRequest: async () => state.user,
}));

vi.mock('$lib/server/quotas', () => ({
  getEffectiveTier: async () => state.tier,
}));

vi.mock('$lib/server/rateLimit', () => ({
  checkRateLimit: () => true,
}));

vi.mock('$lib/server/publicScan', () => ({
  createPublicScan: state.createPublicScan,
}));

const { POST } = await import('./+server');

function request(body: unknown): Request {
  return new Request('https://convertchess.com/api/public-scan', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: new AbortController().signal,
  });
}

beforeEach(() => {
  state.user = { id: 'user-1', email: null };
  state.tier = 'premium';
  state.createPublicScan.mockReset().mockResolvedValue({ id: 'report-1', gamesScanned: 10 });
});

describe('POST /api/public-scan', () => {
  it('rejects a guest with 401 sign_in_required before touching the scan', async () => {
    state.user = null;
    const res = await POST({ request: request({ platform: 'lichess', username: 'magnus' }), getClientAddress: () => '1.2.3.4' } as never);
    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toEqual({ error: 'sign_in_required' });
    expect(state.createPublicScan).not.toHaveBeenCalled();
  });

  it('rejects a signed-in Free user with 403 premium_required and never calls createPublicScan', async () => {
    state.tier = 'free';
    const res = await POST({ request: request({ platform: 'lichess', username: 'magnus' }), getClientAddress: () => '1.2.3.4' } as never);
    expect(res.status).toBe(403);
    await expect(res.json()).resolves.toEqual({ error: 'premium_required' });
    expect(state.createPublicScan).not.toHaveBeenCalled();
  });

  it('lets a Premium user proceed to a successful scan', async () => {
    const res = await POST({ request: request({ platform: 'lichess', username: 'magnus' }), getClientAddress: () => '1.2.3.4' } as never);
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ id: 'report-1', url: '/report/report-1' });
    expect(state.createPublicScan).toHaveBeenCalledWith('lichess', 'magnus', expect.anything());
  });

  it('still validates the username for a Premium user', async () => {
    const res = await POST({ request: request({ platform: 'lichess', username: '!' }), getClientAddress: () => '1.2.3.4' } as never);
    expect(res.status).toBe(400);
    expect(state.createPublicScan).not.toHaveBeenCalled();
  });
});
