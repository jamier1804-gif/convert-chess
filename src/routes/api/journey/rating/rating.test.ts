import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FREE_RATING_TESTS_PER_DAY } from '$lib/limits';

const state = vi.hoisted(() => ({
  ratingTestsFinishedToday: vi.fn(),
  ratingTestsFinishedTotal: vi.fn(),
  startRatingTest: vi.fn(),
}));

vi.mock('$lib/server/auth', () => ({ getUserFromRequest: async () => null }));
vi.mock('$lib/server/levelExams', () => ({
  guestHash: () => 'a'.repeat(64),
  ratingTestsFinishedToday: state.ratingTestsFinishedToday,
  ratingTestsFinishedTotal: state.ratingTestsFinishedTotal,
  startRatingTest: state.startRatingTest,
  journeyEvidenceFor: async () => ({ evidence: [], tests: [] }),
}));
vi.mock('$lib/server/quotas', () => ({
  getEffectiveTier: async () => 'free',
  periodResetAt: () => '2026-10-23T00:00:00.000Z',
  dayKey: () => 'd:2026-10-22',
}));

vi.mock('$lib/server/ratingStart', () => ({ serverStartRating: async () => 900 }));

const { POST } = await import('./+server');

// A fresh address per call keeps the per-connection limit out of unrelated tests.
let ipSeq = 0;
const event = (ip = `203.0.113.${++ipSeq}`, body: unknown = {}) => ({
  request: new Request('https://convertchess.com/api/journey/rating', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  cookies: { get: () => undefined, set: () => {} },
  getClientAddress: () => ip,
}) as never;

beforeEach(() => {
  state.ratingTestsFinishedToday.mockReset();
  state.ratingTestsFinishedTotal.mockReset();
  state.ratingTestsFinishedTotal.mockResolvedValue(0);
  state.startRatingTest.mockReset();
});

describe('POST /api/journey/rating for a guest', () => {
  it('answers 503 rating_unavailable when the daily count cannot be read, without starting a test', async () => {
    state.ratingTestsFinishedToday.mockRejectedValue(new Error('database down'));
    const response = await POST(event());
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'rating_unavailable' });
    expect(state.startRatingTest).not.toHaveBeenCalled();
  });

  it('asks a guest who has finished their one introductory test to make an account', async () => {
    state.ratingTestsFinishedToday.mockResolvedValue(0);
    state.ratingTestsFinishedTotal.mockResolvedValue(1);
    const response = await POST(event());
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ error: 'account_required', benefit: 'second_rating_test' });
    expect(state.startRatingTest).not.toHaveBeenCalled();
  });

  it('refuses once the daily allowance is spent, as quota_exceeded with the allowance used', async () => {
    state.ratingTestsFinishedToday.mockResolvedValue(FREE_RATING_TESTS_PER_DAY);
    const response = await POST(event());
    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({ error: 'quota_exceeded', used: FREE_RATING_TESTS_PER_DAY, limit: FREE_RATING_TESTS_PER_DAY, limit_kind: 'daily' });
  });

  it('lets a guest who quit start again: only finished tests count', async () => {
    state.ratingTestsFinishedToday.mockResolvedValue(0);
    state.startRatingTest.mockResolvedValue({ exam: { id: 'x', started_at: '2026-10-22T00:00:00Z' }, positions: [] });
    const ip = '198.51.100.8';
    expect((await POST(event(ip))).status).toBe(200);
    expect((await POST(event(ip))).status).toBe(200);
  });

  it('reads as spent when the connection limit refuses a fresh cookie', async () => {
    state.ratingTestsFinishedToday.mockResolvedValue(0);
    state.startRatingTest.mockResolvedValue({ exam: { id: 'x', started_at: '2026-10-22T00:00:00Z' }, positions: [] });
    const ip = '198.51.100.7';
    let response = await POST(event(ip));
    for (let i = 0; i < 20 && response.status === 200; i++) response = await POST(event(ip));
    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({ used: FREE_RATING_TESTS_PER_DAY, limit: FREE_RATING_TESTS_PER_DAY, limit_kind: 'daily' });
  });
});

describe('POST /api/journey/rating subjects', () => {
  const started = { exam: { id: 'x', started_at: '2026-11-09T00:00:00Z' }, positions: [] };

  it('starts an endgames test when no subject is named, as older clients do', async () => {
    state.ratingTestsFinishedToday.mockResolvedValue(0);
    state.startRatingTest.mockResolvedValue(started);
    expect((await POST(event())).status).toBe(200);
    expect(state.startRatingTest).toHaveBeenCalledWith(expect.anything(), 900, 'endgames');
  });

  it('rejects a subject that does not exist, before anything is counted or started', async () => {
    const response = await POST(event(undefined, { subject: 'cooking' }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'unknown_subject' });
    expect(state.ratingTestsFinishedToday).not.toHaveBeenCalled();
    expect(state.startRatingTest).not.toHaveBeenCalled();
  });

  it('says a real subject has no test yet, rather than dealing endgame positions for it', async () => {
    const response = await POST(event(undefined, { subject: 'tactics' }));
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: 'subject_not_rated', subject: 'tactics' });
    expect(state.startRatingTest).not.toHaveBeenCalled();
  });

  it('ignores a startRating in the body: the server works it out', async () => {
    state.ratingTestsFinishedToday.mockResolvedValue(0);
    state.startRatingTest.mockResolvedValue(started);
    await POST(event(undefined, { subject: 'endgames', startRating: 2900 }));
    expect(state.startRatingTest).toHaveBeenCalledWith(expect.anything(), 900, 'endgames');
  });
});
