import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Chess } from 'chess.js';
import type { RawGame } from '$lib/import/types';
import type { CreatePublicScanOptions } from './publicScan';

vi.mock('$env/static/public', () => ({ PUBLIC_SUPABASE_URL: 'https://example.supabase.co' }));
vi.mock('$env/static/private', () => ({ SUPABASE_SERVICE_ROLE_KEY: 'service-key' }));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ from: () => { throw new Error('module-level db must not be used in these tests'); } }) }));

const { createPublicScan } = await import('./publicScan');

// A real example.com game that produces one <=7-piece candidate, so a scan
// has something to analyse without hitting the network.
function makeGame(id: string): RawGame {
  const chess = new Chess('8/8/8/4k3/8/8/3RK3/8 w - - 0 1');
  chess.move('Rd5+');
  chess.move('Ke6');
  return {
    platform: 'lichess', id, url: `https://lichess.org/${id}`,
    speed: 'rapid', rated: true, pgn: chess.pgn(), white: 'exampleplayer',
    black: 'opponent', winner: 'black', playedAt: '2026-10-14T00:00:00Z',
  };
}

/** A minimal stand-in for the Supabase client used by createPublicScan. */
function makeDb(opts: { selectError?: { message: string } | null; insertErrors?: Array<{ message: string } | null> } = {}) {
  const insertCalls: unknown[] = [];
  const insertErrors = opts.insertErrors ?? [null];
  return {
    insertCalls,
    client: {
      from: () => ({
        select: () => ({
          eq: () => ({
            gt: () => ({
              order: () => ({
                limit: () => ({
                  maybeSingle: async () => ({ data: null, error: opts.selectError ?? null }),
                }),
              }),
            }),
          }),
        }),
        insert: async (row: unknown) => {
          insertCalls.push(row);
          const idx = Math.min(insertCalls.length - 1, insertErrors.length - 1);
          return { error: insertErrors[idx] };
        },
      }),
      // Only the calls createPublicScan makes are faked; cast once here.
    } as unknown as NonNullable<CreatePublicScanOptions['db']>,
  };
}

const exactFalseEval = () => async () => ({ cp: null, exact: false, uci: null });
const exactTrueEval = () => async () => ({ cp: 100_000, exact: true, uci: null });

describe('createPublicScan', () => {
  beforeEach(() => vi.clearAllMocks());

  it('treats a cache read error as a miss and still fetches games and returns a report', async () => {
    const db = makeDb({ selectError: { message: 'connection reset' } });
    const fetchGames = vi.fn(async () => [makeGame('g1')]);
    const report = await createPublicScan('lichess', 'exampleplayer', undefined, {
      db: db.client, fetchGames, evalForPlayer: exactTrueEval, saveDelaysMs: [],
    });
    expect(fetchGames).toHaveBeenCalled();
    expect(report.gamesScanned).toBe(1);
    expect(db.insertCalls).toHaveLength(1);
  });

  it('retries a failed save up to 3 attempts total and resolves once one succeeds', async () => {
    const db = makeDb({ insertErrors: [{ message: 'timeout' }, { message: 'timeout' }, null] });
    const fetchGames = vi.fn(async () => [makeGame('g1')]);
    const report = await createPublicScan('lichess', 'exampleplayer', undefined, {
      db: db.client, fetchGames, evalForPlayer: exactTrueEval, saveDelaysMs: [0, 0],
    });
    expect(report).toBeDefined();
    expect(db.insertCalls).toHaveLength(3);
  });

  it('rejects with scan_save_failed after 3 failed attempts and does not resolve', async () => {
    const db = makeDb({ insertErrors: [{ message: 'down' }, { message: 'down' }, { message: 'down' }] });
    const fetchGames = vi.fn(async () => [makeGame('g1')]);
    await expect(createPublicScan('lichess', 'exampleplayer', undefined, {
      db: db.client, fetchGames, evalForPlayer: exactTrueEval, saveDelaysMs: [0, 0],
    })).rejects.toThrow('scan_save_failed');
    expect(db.insertCalls).toHaveLength(3);
  });

  it('rejects with no_games and makes no insert when there are no games to scan', async () => {
    const db = makeDb();
    const fetchGames = vi.fn(async () => []);
    await expect(createPublicScan('lichess', 'exampleplayer', undefined, {
      db: db.client, fetchGames, evalForPlayer: exactTrueEval,
    })).rejects.toThrow('no_games');
    expect(db.insertCalls).toHaveLength(0);
  });

  it('caches a report with nothing verified for ~10 minutes instead of the usual 6 hours', async () => {
    const db = makeDb();
    const fetchGames = vi.fn(async () => [makeGame('g1')]);
    const before = Date.now();
    const report = await createPublicScan('lichess', 'exampleplayer', undefined, {
      db: db.client, fetchGames, evalForPlayer: exactFalseEval,
    });
    expect(report.exactEndgamesChecked).toBe(0);
    const row = db.insertCalls[0] as { expires_at: string };
    const ttlMs = Date.parse(row.expires_at) - before;
    expect(ttlMs).toBeGreaterThan(9 * 60 * 1000);
    expect(ttlMs).toBeLessThan(11 * 60 * 1000);
  });
});
