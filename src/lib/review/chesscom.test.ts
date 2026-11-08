import { describe, expect, it } from 'vitest';
import { fetchChesscomGames } from './chesscom';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const BASE = 'https://api.chess.com/pub/player/me/games';

/** A game in a given month, with an id that says where it came from. */
const game = (month: string, n: number, time_class = 'rapid') => ({
  url: `https://www.chess.com/game/live/${month.replace('/', '')}${n}`, pgn: '1. e4 e5', time_class, rated: true, rules: 'chess',
  white: { username: 'Me', result: 'win' }, black: { username: 'Them', result: 'checkmated' },
  end_time: Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 1, 10 + n) / 1000,
});

function site(months: Record<string, ReturnType<typeof game>[]>, log: string[] = []) {
  const impl = (async (url: string) => {
    log.push(url);
    if (url.endsWith('/archives')) return json({ archives: Object.keys(months).map((m) => `${BASE}/${m}`) });
    const month = url.slice(BASE.length + 1);
    return months[month] ? json({ games: months[month] }) : json({}, 404);
  }) as unknown as typeof fetch;
  return { impl, log };
}

describe('fetchChesscomGames', () => {
  const ALL = ['rapid', 'blitz', 'bullet', 'daily'] as never;

  it('returns the newest games first, across months', async () => {
    const { impl } = site({ '2026/09': [game('2026/09', 1), game('2026/09', 2)], '2026/10': [game('2026/10', 1)] });
    const games = await fetchChesscomGames('me', { fetchImpl: impl, speeds: ALL, ratedOnly: false });
    expect(games.map((g) => g.id)).toEqual(['2026101', '2026092', '2026091']);
  });

  it('does not fetch months that ended before the range starts', async () => {
    const months = Object.fromEntries(['2026/01', '2026/02', '2026/03', '2026/04', '2026/05', '2026/06'].map((m) => [m, [game(m, 1)]]));
    const { impl, log } = site(months);
    const since = Date.UTC(2026, 3, 1); // from 1 April
    const games = await fetchChesscomGames('me', { fetchImpl: impl, since, speeds: ALL, ratedOnly: false, max: 500, maxArchives: 14 });
    expect(games).toHaveLength(3);
    const fetched = log.filter((u) => !u.endsWith('/archives')).map((u) => u.slice(BASE.length + 1)).sort();
    expect(fetched).toEqual(['2026/04', '2026/05', '2026/06']);
  });

  it('trims a month that straddles the start of the range, by the game\'s own date', async () => {
    const { impl } = site({ '2026/05': [game('2026/05', 1), game('2026/05', 15)] }); // played on 11 May and 25 May
    const since = Date.UTC(2026, 4, 20);
    const games = await fetchChesscomGames('me', { fetchImpl: impl, since, speeds: ALL, ratedOnly: false });
    expect(games).toHaveLength(1);
    expect(Date.parse(games[0].playedAt!)).toBeGreaterThanOrEqual(since);
  });

  it('stops at the cap and does not pull older months it does not need', async () => {
    const months = Object.fromEntries(['2026/05', '2026/06', '2026/07', '2026/08', '2026/09', '2026/10'].map((m) => [m, [game(m, 1), game(m, 2)]]));
    const { impl, log } = site(months);
    const games = await fetchChesscomGames('me', { fetchImpl: impl, max: 2, speeds: ALL, ratedOnly: false });
    expect(games).toHaveLength(2);
    // Three months at a time: the newest batch is enough, the next is never asked for.
    expect(log.filter((u) => !u.endsWith('/archives'))).toHaveLength(3);
  });

  it('gives up on a rate limit rather than returning a quietly shortened list', async () => {
    const impl = (async (url: string) => (url.endsWith('/archives') ? json({ archives: [`${BASE}/2026/09`, `${BASE}/2026/10`] }) : json({}, 429))) as unknown as typeof fetch;
    await expect(fetchChesscomGames('me', { fetchImpl: impl })).rejects.toThrow(/rate limited/);
  });

  it('leaves out a month that fails, and keeps the rest', async () => {
    const impl = (async (url: string) => (url.endsWith('/archives')
      ? json({ archives: [`${BASE}/2026/09`, `${BASE}/2026/10`] })
      : url.endsWith('2026/10') ? json({}, 500) : json({ games: [game('2026/09', 1)] }))) as unknown as typeof fetch;
    const games = await fetchChesscomGames('me', { fetchImpl: impl, speeds: ALL, ratedOnly: false });
    expect(games).toHaveLength(1);
  });

  it('keeps the games in order when months arrive in a different order than they were asked for', async () => {
    const delays: Record<string, number> = { '2026/10': 30, '2026/09': 5, '2026/08': 15 };
    const impl = (async (url: string) => {
      if (url.endsWith('/archives')) return json({ archives: [`${BASE}/2026/08`, `${BASE}/2026/09`, `${BASE}/2026/10`] });
      const m = url.slice(BASE.length + 1);
      await new Promise((r) => setTimeout(r, delays[m]));
      return json({ games: [game(m, 1)] });
    }) as unknown as typeof fetch;
    const games = await fetchChesscomGames('me', { fetchImpl: impl, speeds: ALL, ratedOnly: false });
    expect(games.map((g) => g.id)).toEqual(['2026101', '2026091', '2026081']);
  });
});
