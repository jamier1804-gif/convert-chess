import { describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ subjectRatingsFor: vi.fn() }));

vi.mock('$lib/server/auth', () => ({ getUserFromRequest: async () => ({ id: 'user-1' }) }));
vi.mock('$lib/server/levelExams', () => ({
  guestHash: () => null,
  subjectRatingsFor: state.subjectRatingsFor,
}));

const { GET } = await import('./+server');
const event = () => ({ request: new Request('https://convertchess.com/api/journey/ratings'), cookies: { get: () => undefined } }) as never;

describe('GET /api/journey/ratings', () => {
  it('returns a level for every subject, for the signed-in player', async () => {
    const subjects = [{ subject: 'endgames', ratable: true, rating: 1300, tests: 2, lastAt: '2026-11-09T10:00:00.000Z' }];
    state.subjectRatingsFor.mockResolvedValue(subjects);
    const response = await GET(event());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ subjects });
    expect(state.subjectRatingsFor).toHaveBeenCalledWith({ userId: 'user-1', guestHash: null });
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('answers 503 rather than an empty list when the ratings cannot be read', async () => {
    state.subjectRatingsFor.mockRejectedValue(new Error('database down'));
    const response = await GET(event());
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'ratings_unavailable' });
  });
});
