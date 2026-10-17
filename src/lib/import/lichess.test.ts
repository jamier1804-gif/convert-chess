import { describe, it, expect, vi } from 'vitest';
import { fetchLichessGames, lichessLineToRawGame } from './lichess';

describe('lichessLineToRawGame', () => {
  it('maps a standard NDJSON line', () => {
    const g = lichessLineToRawGame({
      id: 'abc12345',
      rated: true,
      speed: 'rapid',
      winner: 'white',
      createdAt: 1_700_000_000_000,
      pgn: '1. e4 e5 *',
      players: { white: { user: { name: 'Me' } }, black: { user: { name: 'Opp' } } },
    })!;
    expect(g.platform).toBe('lichess');
    expect(g.id).toBe('abc12345');
    expect(g.white).toBe('me');
    expect(g.winner).toBe('white');
  });
});

describe('fetchLichessGames', () => {
  it('throws upstream_busy on a non-OK, non-404/429 response', async () => {
    const fetchImpl = vi.fn(async () => new Response('', { status: 503, statusText: 'Service Unavailable' })) as unknown as typeof fetch;
    await expect(fetchLichessGames('me', { fetchImpl })).rejects.toThrow(/upstream_busy/);
  });

  it('wraps a network error as upstream_busy when the signal was not aborted', async () => {
    const fetchImpl = vi.fn(async () => { throw new Error('socket hang up'); }) as unknown as typeof fetch;
    await expect(fetchLichessGames('me', { fetchImpl })).rejects.toThrow(/upstream_busy/);
  });

  it('rethrows the original abort error unchanged when the signal was aborted', async () => {
    const controller = new AbortController();
    const abortError = new DOMException('Aborted', 'AbortError');
    const fetchImpl = vi.fn(async () => {
      controller.abort();
      throw abortError;
    }) as unknown as typeof fetch;
    await expect(fetchLichessGames('me', { fetchImpl, signal: controller.signal })).rejects.toBe(abortError);
  });

  it('parses a normal NDJSON body', async () => {
    const body = [
      JSON.stringify({ id: 'g1', rated: true, speed: 'rapid', createdAt: 1, pgn: '*', players: { white: { user: { name: 'Me' } }, black: { user: { name: 'Opp' } } } }),
      '',
    ].join('\n');
    const fetchImpl = vi.fn(async () => new Response(body, { status: 200 })) as unknown as typeof fetch;
    const out = await fetchLichessGames('me', { fetchImpl });
    expect(out.map((g) => g.id)).toEqual(['g1']);
  });
});
