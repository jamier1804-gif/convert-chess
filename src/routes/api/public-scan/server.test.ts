import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ createPublicScan: vi.fn() }));

vi.mock('$lib/server/publicScan', () => ({ createPublicScan: state.createPublicScan }));
vi.mock('$lib/server/rateLimit', () => ({ checkRateLimit: () => true }));

const { POST } = await import('./+server');

function request(body: unknown): Request {
  return new Request('https://convertchess.com/api/public-scan', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function event(body: unknown) {
  return { request: request(body), getClientAddress: () => '1.2.3.4' } as never;
}

describe('POST /api/public-scan error mapping', () => {
  beforeEach(() => { state.createPublicScan.mockReset(); });

  it('maps no_games to 422', async () => {
    state.createPublicScan.mockRejectedValue(new Error('no_games'));
    const res = await POST(event({ platform: 'lichess', username: 'me' }));
    expect(res.status).toBe(422);
    await expect(res.json()).resolves.toEqual({ error: 'no_games' });
  });

  it('maps scan_save_failed to 503', async () => {
    state.createPublicScan.mockRejectedValue(new Error('scan_save_failed'));
    const res = await POST(event({ platform: 'lichess', username: 'me' }));
    expect(res.status).toBe(503);
    await expect(res.json()).resolves.toEqual({ error: 'scan_save_failed' });
  });

  it('maps an upstream_busy-tagged message to 503 upstream_busy', async () => {
    state.createPublicScan.mockRejectedValue(new Error('Lichess games fetch failed: 503 Service Unavailable (upstream_busy)'));
    const res = await POST(event({ platform: 'lichess', username: 'me' }));
    expect(res.status).toBe(503);
    await expect(res.json()).resolves.toEqual({ error: 'upstream_busy' });
  });

  it('maps an undici "fetch failed" network error to 503 upstream_busy', async () => {
    state.createPublicScan.mockRejectedValue(new Error('fetch failed'));
    const res = await POST(event({ platform: 'lichess', username: 'me' }));
    expect(res.status).toBe(503);
    await expect(res.json()).resolves.toEqual({ error: 'upstream_busy' });
  });

  it('falls back to 502 scan_failed for anything else', async () => {
    state.createPublicScan.mockRejectedValue(new Error('something weird'));
    const res = await POST(event({ platform: 'lichess', username: 'me' }));
    expect(res.status).toBe(502);
    await expect(res.json()).resolves.toEqual({ error: 'scan_failed' });
  });
});
