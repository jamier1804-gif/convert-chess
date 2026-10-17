import { describe, it, expect, vi } from 'vitest';
import { chesscomGameToRawGame, fetchChesscomGames } from './chesscom';

const baseGame = {
  url: 'https://www.chess.com/game/live/123',
  pgn: '[Event "x"]\n\n1. e4 e5 *',
  time_class: 'rapid',
  rated: true,
  rules: 'chess',
  end_time: 1_700_000_000,
  white: { username: 'Me', result: 'win' },
  black: { username: 'Opp', result: 'resigned' },
};

describe('chesscomGameToRawGame', () => {
  it('maps a standard game and reads the winner from result strings', () => {
    const g = chesscomGameToRawGame(baseGame)!;
    expect(g.platform).toBe('chesscom');
    expect(g.id).toBe('123');
    expect(g.white).toBe('me');
    expect(g.black).toBe('opp');
    expect(g.winner).toBe('white');
    expect(g.speed).toBe('rapid');
    expect(g.playedAt).toBe(new Date(1_700_000_000 * 1000).toISOString());
  });

  it('reads a draw when neither side has result "win"', () => {
    const g = chesscomGameToRawGame({
      ...baseGame,
      white: { username: 'Me', result: 'agreed' },
      black: { username: 'Opp', result: 'agreed' },
    })!;
    expect(g.winner).toBeNull();
  });

  it('maps daily → correspondence', () => {
    const g = chesscomGameToRawGame({ ...baseGame, time_class: 'daily' })!;
    expect(g.speed).toBe('correspondence');
  });

  it('rejects non-standard variants', () => {
    expect(chesscomGameToRawGame({ ...baseGame, rules: 'chess960' })).toBeNull();
  });

  it('rejects objects with no pgn', () => {
    expect(chesscomGameToRawGame({ ...baseGame, pgn: undefined })).toBeNull();
  });
});

describe('fetchChesscomGames', () => {
  function mockFetch(archives: string[], byUrl: Record<string, unknown>) {
    return vi.fn(async (url: string) => {
      if (url.endsWith('/games/archives')) {
        return new Response(JSON.stringify({ archives }), { status: 200 });
      }
      const body = byUrl[url];
      if (body === undefined) return new Response('not found', { status: 404 });
      return new Response(JSON.stringify(body), { status: 200 });
    }) as unknown as typeof fetch;
  }

  it('walks archives newest-first and trims to `max`, newest game first', async () => {
    const archives = [
      'https://api.chess.com/pub/player/me/games/2026/01',
      'https://api.chess.com/pub/player/me/games/2026/02',
    ];
    const g = (n: number, end: number) => ({
      ...baseGame, url: `https://www.chess.com/game/live/${n}`, end_time: end,
    });
    const fetchImpl = mockFetch(archives, {
      [archives[0]]: { games: [g(1, 100), g(2, 200)] },
      [archives[1]]: { games: [g(3, 300), g(4, 400)] },
    });
    const out = await fetchChesscomGames('me', { max: 3, fetchImpl, speeds: ['rapid'] });
    expect(out.map((x) => x.id)).toEqual(['4', '3', '2']); // Feb before Jan, newest within month first
  });

  it('throws a "not found" error on 404 from the archives list', async () => {
    const fetchImpl = vi.fn(async () => new Response('', { status: 404 })) as unknown as typeof fetch;
    await expect(fetchChesscomGames('ghost', { fetchImpl })).rejects.toThrow(/not found/i);
  });


  it('aborts a Chess.com request rather than hanging or pretending there are no games', async () => {
    const controller = new AbortController();
    const fetchImpl = vi.fn((url: string, init?: RequestInit) => {
      if (url.endsWith('/games/archives')) {
        return Promise.resolve(new Response(JSON.stringify({
          archives: ['https://api.chess.com/pub/player/me/games/2026/10'],
        }), { status: 200 }));
      }
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
      });
    }) as unknown as typeof fetch;
    const scan = fetchChesscomGames('me', { signal: controller.signal, fetchImpl, maxArchives: 1 });
    await vi.waitFor(() => expect(vi.mocked(fetchImpl).mock.calls).toHaveLength(2));
    controller.abort();
    await expect(scan).rejects.toThrow(/timeout/i);
  });

  it('passes an abort signal to the archives-index request', async () => {
    const fetchImpl = vi.fn(async (_url: string, init?: RequestInit) => {
      expect(init?.signal).toBeDefined();
      return new Response(JSON.stringify({ archives: [] }), { status: 200 });
    }) as unknown as typeof fetch;
    await expect(fetchChesscomGames('me', { fetchImpl })).resolves.toEqual([]);
  });

  it('rethrows a rate-limit on an individual archive instead of skipping it', async () => {
    const archives = ['https://api.chess.com/pub/player/me/games/2026/01'];
    const fetchImpl = vi.fn(async (url: string) => {
      if (url.endsWith('/games/archives')) {
        return new Response(JSON.stringify({ archives }), { status: 200 });
      }
      return new Response('', { status: 429 });
    }) as unknown as typeof fetch;
    await expect(fetchChesscomGames('me', { fetchImpl })).rejects.toThrow(/rate limited/i);
  });

  it('throws upstream_busy rather than returning partial data when one archive 5xxs', async () => {
    const archives = [
      'https://api.chess.com/pub/player/me/games/2026/01',
      'https://api.chess.com/pub/player/me/games/2026/02',
    ];
    const fetchImpl = vi.fn(async (url: string) => {
      if (url.endsWith('/games/archives')) {
        return new Response(JSON.stringify({ archives }), { status: 200 });
      }
      if (url === archives[1]) return new Response(JSON.stringify({ games: [] }), { status: 200 });
      return new Response('', { status: 503, statusText: 'Service Unavailable' });
    }) as unknown as typeof fetch;
    await expect(fetchChesscomGames('me', { fetchImpl })).rejects.toThrow(/upstream_busy/);
  });

  it('throws upstream_busy when the archives list itself 5xxs', async () => {
    const fetchImpl = vi.fn(async () => new Response('', { status: 503, statusText: 'Service Unavailable' })) as unknown as typeof fetch;
    await expect(fetchChesscomGames('me', { fetchImpl })).rejects.toThrow(/upstream_busy/);
  });

  it('filters unrated games when ratedOnly', async () => {
    const archives = ['https://api.chess.com/pub/player/me/games/2026/01'];
    const fetchImpl = mockFetch(archives, {
      [archives[0]]: {
        games: [
          { ...baseGame, url: 'https://www.chess.com/game/live/10', rated: true },
          { ...baseGame, url: 'https://www.chess.com/game/live/11', rated: false },
        ],
      },
    });
    const out = await fetchChesscomGames('me', { fetchImpl, speeds: ['rapid'] });
    expect(out.map((x) => x.id)).toEqual(['10']);
  });
});
