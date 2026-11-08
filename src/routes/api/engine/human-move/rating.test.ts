import { describe, expect, it, vi, beforeEach } from 'vitest';

const { infer, defaultRating } = vi.hoisted(() => ({ infer: vi.fn(), defaultRating: vi.fn() }));
vi.mock('$lib/server/maia', () => ({
  MAIA_MIN_ELO: 600,
  MAIA_MAX_ELO: 2600,
  humanMoveProbabilities: infer,
  requestMaiaElo: defaultRating,
}));
vi.mock('$lib/server/rateLimit', () => ({ checkRateLimit: () => true }));
import { POST } from './+server';

const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
function request(body: object) {
  return POST({ request: new Request('http://localhost/api/engine/human-move', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), cookies: {}, getClientAddress: () => '127.0.0.1' } as never);
}

describe('Maia opponent rating', () => {
  beforeEach(() => { infer.mockReset(); defaultRating.mockReset(); infer.mockResolvedValue(new Map([['e2e4', 1]])); defaultRating.mockResolvedValue(1400); });
  it('passes the chosen rating to Maia', async () => {
    const response = await request({ fen, moves: ['e2e4'], elo: 1100 });
    expect(response.status).toBe(200);
    expect(infer).toHaveBeenCalledWith(fen, 1100);
    expect(defaultRating).not.toHaveBeenCalled();
  });
  it('preserves the existing default when no rating is selected', async () => {
    await request({ fen, moves: ['e2e4'] });
    expect(infer).toHaveBeenCalledWith(fen, 1400);
  });
  it('rejects ratings outside the supported range', async () => {
    expect((await request({ fen, moves: ['e2e4'], elo: 3000 })).status).toBe(400);
    expect(infer).not.toHaveBeenCalled();
  });
});
