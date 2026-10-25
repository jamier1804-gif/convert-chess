import { beforeEach, describe, expect, it, vi } from 'vitest';

// /api/public-scan is open to everyone: the report is the free hook and
// replaying its positions is Premium. Free scans are rate limited per IP and
// site-wide before any scan work; Premium has its own per-user allowance.

const state = vi.hoisted(() => ({
  user: null as { id: string; email: string | null } | null,
  tier: 'free' as 'free' | 'premium',
  createPublicScan: vi.fn(),
  limited: new Set<string>(),
  keys: [] as string[],
}));

vi.mock('$lib/server/auth', () => ({
  getUserFromRequest: async () => state.user,
}));

vi.mock('$lib/server/quotas', () => ({
  getEffectiveTier: async () => state.tier,
}));

vi.mock('$lib/server/rateLimit', () => ({
  checkRateLimit: (key: string) => { state.keys.push(key); return !state.limited.has(key); },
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
  state.limited = new Set();
  state.keys = [];
});

describe('POST /api/public-scan', () => {
  it('lets a guest scan, counted against their IP and the site-wide free cap', async () => {
    state.user = null;
    const res = await POST({ request: request({ platform: 'lichess', username: 'magnus' }), getClientAddress: () => '1.2.3.4' } as never);
    expect(res.status).toBe(200);
    expect(state.keys).toEqual(['public-scan-free:1.2.3.4', 'public-scan-free:all']);
    expect(state.createPublicScan).toHaveBeenCalledWith('lichess', 'magnus', expect.anything());
  });

  it('lets a signed-in Free user scan under the free limits', async () => {
    state.tier = 'free';
    const res = await POST({ request: request({ platform: 'lichess', username: 'magnus' }), getClientAddress: () => '1.2.3.4' } as never);
    expect(res.status).toBe(200);
    expect(state.keys).toEqual(['public-scan-free:1.2.3.4', 'public-scan-free:all']);
  });

  it('refuses a free scan over the per-IP limit before any scan work', async () => {
    state.user = null;
    state.limited.add('public-scan-free:1.2.3.4');
    const res = await POST({ request: request({ platform: 'lichess', username: 'magnus' }), getClientAddress: () => '1.2.3.4' } as never);
    expect(res.status).toBe(429);
    expect(state.createPublicScan).not.toHaveBeenCalled();
  });

  it('refuses a free scan when the site-wide free cap is reached', async () => {
    state.user = null;
    state.limited.add('public-scan-free:all');
    const res = await POST({ request: request({ platform: 'lichess', username: 'magnus' }), getClientAddress: () => '1.2.3.4' } as never);
    expect(res.status).toBe(503);
    await expect(res.json()).resolves.toEqual({ error: 'upstream_busy' });
    expect(state.createPublicScan).not.toHaveBeenCalled();
  });

  it('lets a Premium user proceed to a successful scan', async () => {
    const res = await POST({ request: request({ platform: 'lichess', username: 'magnus' }), getClientAddress: () => '1.2.3.4' } as never);
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ id: 'report-1', url: '/report/report-1' });
    expect(state.createPublicScan).toHaveBeenCalledWith('lichess', 'magnus', expect.anything());
    expect(state.keys).toEqual(['public-scan:user-1']);
  });

  it('still validates the username for a Premium user', async () => {
    const res = await POST({ request: request({ platform: 'lichess', username: '!' }), getClientAddress: () => '1.2.3.4' } as never);
    expect(res.status).toBe(400);
    expect(state.createPublicScan).not.toHaveBeenCalled();
  });
});
