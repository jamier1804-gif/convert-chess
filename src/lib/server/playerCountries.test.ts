import { beforeEach, describe, expect, it } from 'vitest';
import { clearCountryCache, opponentCountries } from './playerCountries';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const chesscomProfile = (cc: string) => json({ username: 'x', country: `https://api.chess.com/pub/country/${cc}` });

beforeEach(() => clearCountryCache());

describe('opponentCountries on Chess.com', () => {
  it('looks each opponent up once and reads their country', async () => {
    const asked: string[] = [];
    const fetchImpl = (async (url: string) => { asked.push(url); return chesscomProfile(url.endsWith('anna') ? 'CZ' : 'NO'); }) as unknown as typeof fetch;
    const result = await opponentCountries('chesscom', ['Anna', 'bob', 'anna'], { fetchImpl });
    expect(result.get('anna')).toBe('CZ');
    expect(result.get('bob')).toBe('NO');
    expect(asked).toHaveLength(2);
  });

  it('remembers answers, so the same opponent is not asked about twice', async () => {
    let calls = 0;
    const fetchImpl = (async () => { calls++; return chesscomProfile('US'); }) as unknown as typeof fetch;
    await opponentCountries('chesscom', ['anna'], { fetchImpl });
    await opponentCountries('chesscom', ['anna'], { fetchImpl });
    expect(calls).toBe(1);
  });

  it('forgets a hit after a week and a miss after an hour', async () => {
    let t = 0;
    let calls = 0;
    const fetchImpl = (async (url: string) => { calls++; return url.endsWith('gone') ? json({}, 404) : chesscomProfile('US'); }) as unknown as typeof fetch;
    const now = () => t;
    await opponentCountries('chesscom', ['anna', 'gone'], { fetchImpl, now });
    t = 2 * 3_600_000;
    await opponentCountries('chesscom', ['anna', 'gone'], { fetchImpl, now });
    expect(calls).toBe(3); // only the closed account is asked again
    t = 8 * 86_400_000;
    await opponentCountries('chesscom', ['anna'], { fetchImpl, now });
    expect(calls).toBe(4);
  });

  it('gives a closed account no flag, leaves a failed lookup out so it can be retried, and does not let it stop the rest', async () => {
    const fetchImpl = (async (url: string) => (url.endsWith('gone') ? json({}, 404) : url.endsWith('boom') ? Promise.reject(new Error('network')) : chesscomProfile('FR'))) as unknown as typeof fetch;
    const result = await opponentCountries('chesscom', ['gone', 'boom', 'anna'], { fetchImpl });
    expect(result.get('gone')).toBeNull();
    expect(result.has('boom')).toBe(false);
    expect(result.get('anna')).toBe('FR');
  });

  it('stops asking after a rate limit and does not remember it as "no country"', async () => {
    let calls = 0;
    const fetchImpl = (async () => { calls++; return json({}, 429); }) as unknown as typeof fetch;
    const names = Array.from({ length: 30 }, (_, i) => `player${i}`);
    const result = await opponentCountries('chesscom', names, { fetchImpl });
    expect(calls).toBeLessThanOrEqual(5);
    expect(result.size).toBe(0); // nobody was reached, so nobody is reported as having no country
    // a later lookup is allowed to try again
    const ok = (async () => chesscomProfile('US')) as unknown as typeof fetch;
    expect((await opponentCountries('chesscom', ['player0'], { fetchImpl: ok })).get('player0')).toBe('US');
  });

  it('skips names that cannot be usernames, such as an engine opponent', async () => {
    let calls = 0;
    const fetchImpl = (async () => { calls++; return chesscomProfile('US'); }) as unknown as typeof fetch;
    const result = await opponentCountries('chesscom', ['stockfish level 3', 'a'], { fetchImpl });
    expect(calls).toBe(0);
    expect([...result.values()]).toEqual([null, null]);
  });

  it('stops when its time budget is spent', async () => {
    let t = 0;
    let calls = 0;
    const fetchImpl = (async () => { calls++; t += 5_000; return chesscomProfile('US'); }) as unknown as typeof fetch;
    const names = Array.from({ length: 40 }, (_, i) => `p${i}x`);
    const result = await opponentCountries('chesscom', names, { fetchImpl, now: () => t, budgetMs: 8_000 });
    expect(calls).toBeLessThan(40);
    // Those not reached are absent, not "no country", and a second ask picks them up.
    expect(result.size).toBe(calls);
    const more = await opponentCountries('chesscom', names, { fetchImpl, now: () => t, budgetMs: 8_000 });
    expect(more.size).toBeGreaterThan(result.size);
  });
});

describe('opponentCountries on Lichess', () => {
  it('asks for everyone in one request and keeps only players who set a flag', async () => {
    const bodies: string[] = [];
    const fetchImpl = (async (_url: string, init: RequestInit) => {
      bodies.push(String(init.body));
      return json([{ id: 'anna', profile: { flag: 'CZ' } }, { id: 'bob', profile: {} }]);
    }) as unknown as typeof fetch;
    const result = await opponentCountries('lichess', ['anna', 'bob', 'closed_acct'], { fetchImpl });
    expect(bodies).toEqual(['anna,bob,closed_acct']);
    expect(result.get('anna')).toBe('CZ');
    expect(result.get('bob')).toBeNull();
    expect(result.get('closed_acct')).toBeNull();
  });

  it('does not remember a failed request as "no flag"', async () => {
    const down = (async () => json({}, 500)) as unknown as typeof fetch;
    expect((await opponentCountries('lichess', ['anna'], { fetchImpl: down })).has('anna')).toBe(false);
    const up = (async () => json([{ id: 'anna', profile: { flag: 'NO' } }])) as unknown as typeof fetch;
    expect((await opponentCountries('lichess', ['anna'], { fetchImpl: up })).get('anna')).toBe('NO');
  });
});
