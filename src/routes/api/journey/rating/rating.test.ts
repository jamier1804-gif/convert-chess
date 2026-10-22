import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FREE_RATING_TESTS_PER_WEEK } from '$lib/limits';

const state = vi.hoisted(() => ({
  sessionsStartedThisWeek: vi.fn(),
  startRatingTest: vi.fn(),
}));

vi.mock('$lib/server/auth', () => ({ getUserFromRequest: async () => null }));
vi.mock('$lib/server/levelExams', () => ({
  guestHash: () => 'a'.repeat(64),
  sessionsStartedThisWeek: state.sessionsStartedThisWeek,
  startRatingTest: state.startRatingTest,
  journeyEvidenceFor: async () => ({ evidence: [], tests: [] }),
}));
vi.mock('$lib/server/quotas', () => ({
  enforceQuota: vi.fn(),
  periodResetAt: () => '2026-10-23T00:00:00.000Z',
  weekKey: () => 'w:2026-W43',
}));

const { POST } = await import('./+server');

// A fresh address per call keeps the per-connection limit out of unrelated tests.
let ipSeq = 0;
const event = (ip = `203.0.113.${++ipSeq}`) => ({
  request: new Request('https://convertchess.com/api/journey/rating', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }),
  cookies: { get: () => undefined, set: () => {} },
  getClientAddress: () => ip,
}) as never;

beforeEach(() => {
  state.sessionsStartedThisWeek.mockReset();
  state.startRatingTest.mockReset();
});

describe('POST /api/journey/rating for a guest', () => {
  it('answers 503 rating_unavailable when the weekly count cannot be read, without starting a test', async () => {
    state.sessionsStartedThisWeek.mockRejectedValue(new Error('database down'));
    const response = await POST(event());
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'rating_unavailable' });
    expect(state.startRatingTest).not.toHaveBeenCalled();
  });

  it('refuses once the weekly allowance is spent, as quota_exceeded with the allowance used', async () => {
    state.sessionsStartedThisWeek.mockResolvedValue(FREE_RATING_TESTS_PER_WEEK);
    const response = await POST(event());
    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({ error: 'quota_exceeded', used: FREE_RATING_TESTS_PER_WEEK, limit: FREE_RATING_TESTS_PER_WEEK, limit_kind: 'weekly' });
  });

  it('reads as spent when the connection limit refuses a fresh cookie', async () => {
    state.sessionsStartedThisWeek.mockResolvedValue(0);
    state.startRatingTest.mockResolvedValue({ exam: { id: 'x', started_at: '2026-10-22T00:00:00Z' }, positions: [] });
    const ip = '198.51.100.7';
    for (let i = 0; i < FREE_RATING_TESTS_PER_WEEK; i++) await POST(event(ip));
    const response = await POST(event(ip));
    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({ used: FREE_RATING_TESTS_PER_WEEK, limit: FREE_RATING_TESTS_PER_WEEK, limit_kind: 'weekly' });
  });
});
