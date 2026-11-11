import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ chesscom: vi.fn(), lichess: vi.fn(), limit: vi.fn() }));
vi.mock('$lib/review/chesscom', () => ({ fetchChesscomGames: state.chesscom }));
vi.mock('$lib/review/lichess', () => ({ fetchLichessGames: state.lichess }));
vi.mock('$lib/server/rateLimit', () => ({ checkRateLimit: state.limit }));

const { GET } = await import('./+server');

const DAY = 86_400_000;
const game = (i: number) => ({
  platform: 'chesscom', id: String(i), url: '', speed: 'rapid', rated: true, pgn: `1. e4 e5 ${i}`, white: 'me', black: 'them',
  winner: null, playedAt: '2026-11-01T00:00:00Z', termination: 'agreement', analysis: [{ eval: 12 }], bookPlies: 6,
});
const games = (n: number) => Array.from({ length: n }, (_, i) => game(i));
const call = (query: string) => GET({ url: new URL(`https://convertchess.com/api/review/games?username=me&${query}`), getClientAddress: () => '203.0.113.7' } as never);

beforeEach(() => {
  state.chesscom.mockReset(); state.lichess.mockReset(); state.limit.mockReset();
  state.limit.mockReturnValue(true);
});

describe('GET /api/review/games by count', () => {
  it('still returns the newest games with their moves, as before', async () => {
    state.chesscom.mockResolvedValue(games(30));
    const body = await (await call('platform=chesscom&count=15')).json();
    expect(body.games).toHaveLength(15);
    expect(body.games.every((g: { pgn: string }) => g.pgn)).toBe(true);
    expect(body.truncated).toBe(false);
    expect(state.chesscom.mock.calls[0][1]).not.toHaveProperty('since');
  });
});

describe('GET /api/review/games by time range', () => {
  it('asks for everything back to the start of the range', async () => {
    state.chesscom.mockResolvedValue(games(5));
    const before = Date.now();
    await call('platform=chesscom&range=3m');
    const opts = state.chesscom.mock.calls[0][1];
    expect(opts.since).toBeGreaterThanOrEqual(before - 91 * DAY - 5_000);
    expect(opts.since).toBeLessThanOrEqual(Date.now() - 91 * DAY + 5_000);
    expect(opts.max).toBe(500);
    expect(opts.maxArchives).toBeGreaterThanOrEqual(13); // a year is thirteen monthly archives at the most
  });

  it('sends moves only for the newest games it was asked to grade, so a big range stays small', async () => {
    state.chesscom.mockResolvedValue(games(120));
    const body = await (await call('platform=chesscom&range=1y&graded=30')).json();
    expect(body.games).toHaveLength(120);
    expect(body.games.slice(0, 30).every((g: { pgn: string }) => g.pgn)).toBe(true);
    const rest = body.games.slice(30);
    expect(rest.every((g: { pgn: string; analysis?: unknown }) => g.pgn === '' && g.analysis === undefined)).toBe(true);
    // ...but they keep what the overview and map need
    expect(rest[0]).toMatchObject({ id: '30', white: 'me', black: 'them', playedAt: '2026-11-01T00:00:00Z', termination: 'agreement' });
  });

  it('defaults to grading 30 and never more than 60, whatever is asked', async () => {
    state.chesscom.mockResolvedValue(games(200));
    const dflt = await (await call('platform=chesscom&range=6m')).json();
    expect(dflt.games.filter((g: { pgn: string }) => g.pgn)).toHaveLength(30);
    const greedy = await (await call('platform=chesscom&range=6m&graded=500')).json();
    expect(greedy.games.filter((g: { pgn: string }) => g.pgn)).toHaveLength(60);
  });

  it('says so when the cap cut the range short', async () => {
    state.chesscom.mockResolvedValue(games(500));
    expect((await (await call('platform=chesscom&range=1y')).json()).truncated).toBe(true);
    state.chesscom.mockResolvedValue(games(499));
    expect((await (await call('platform=chesscom&range=1y')).json()).truncated).toBe(false);
  });

  it('pulls fewer from Lichess, which serves games slowly', async () => {
    state.lichess.mockResolvedValue(games(300));
    const body = await (await call('platform=lichess&range=1y')).json();
    expect(state.lichess.mock.calls[0][1].max).toBe(300);
    expect(body.truncated).toBe(true);
  });

  it('refuses a range it does not know, and a count dressed up as one', async () => {
    for (const bad of ['range=2y', 'range=30', 'range=', 'range=3M']) {
      const response = await call(`platform=chesscom&${bad}`);
      expect(response.status, bad).toBe(400);
      expect(await response.json()).toEqual({ error: 'bad_range' });
    }
    expect(state.chesscom).not.toHaveBeenCalled();
  });

  it('has its own smaller allowance, apart from the count lookups', async () => {
    state.chesscom.mockResolvedValue(games(1));
    await call('platform=chesscom&range=3m');
    await call('platform=chesscom&count=15');
    expect(state.limit.mock.calls[0]).toEqual(['review-games-range:203.0.113.7', 6, 600_000]);
    expect(state.limit.mock.calls[1]).toEqual(['review-games:203.0.113.7', 30, 600_000]);
  });

  it('answers 429 when the allowance is spent, without fetching anything', async () => {
    state.limit.mockReturnValue(false);
    expect((await call('platform=chesscom&range=3m')).status).toBe(429);
    expect(state.chesscom).not.toHaveBeenCalled();
  });

  it('turns a site error into the codes the page already understands', async () => {
    state.chesscom.mockRejectedValue(new Error('Chess.com: user "me" not found'));
    expect((await call('platform=chesscom&range=3m')).status).toBe(404);
    state.chesscom.mockRejectedValue(new Error('Chess.com: rate limited — retry after a minute'));
    expect((await call('platform=chesscom&range=3m')).status).toBe(429);
  });
});

describe('GET /api/review/games by speed', () => {
  it('asks the site for only the speeds picked, rapid taking classical with it', async () => {
    state.lichess.mockResolvedValue(games(5));
    await call('platform=lichess&count=30&speeds=blitz,rapid');
    expect(state.lichess.mock.calls[0][1].speeds).toEqual(['blitz', 'rapid', 'classical']);
  });

  it('takes every speed when none, or only unknown ones, are asked for', async () => {
    state.chesscom.mockResolvedValue(games(5));
    await call('platform=chesscom&count=30&speeds=nonsense');
    await call('platform=chesscom&count=30');
    for (const [, opts] of state.chesscom.mock.calls) expect(opts.speeds).toHaveLength(5);
  });
});
