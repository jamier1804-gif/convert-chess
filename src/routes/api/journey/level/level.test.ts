import { describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ playerRatingFor: vi.fn() }));

vi.mock('$lib/server/auth', () => ({ getUserFromRequest: async () => ({ id: 'user-1' }) }));
vi.mock('$lib/server/levelExams', () => ({
  guestHash: () => null,
  playerRatingFor: state.playerRatingFor,
}));

const { GET } = await import('./+server');
const event = () => ({ request: new Request('https://convertchess.com/api/journey/level'), cookies: { get: () => undefined } }) as never;

describe('GET /api/journey/level', () => {
  it('returns the signed-in player\'s one level', async () => {
    const level = { rating: 1300, tests: 2, lastAt: '2026-11-09T10:00:00.000Z', history: [] };
    state.playerRatingFor.mockResolvedValue(level);
    const response = await GET(event());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ level });
    expect(state.playerRatingFor).toHaveBeenCalledWith({ userId: 'user-1', guestHash: null });
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('answers 503 rather than an empty level when it cannot be read', async () => {
    state.playerRatingFor.mockRejectedValue(new Error('database down'));
    const response = await GET(event());
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'level_unavailable' });
  });
});
