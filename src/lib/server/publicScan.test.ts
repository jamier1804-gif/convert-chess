import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import type { RawGame } from '$lib/import/types';
import { buildPublicScanReport, evaluationCutoff, tablebaseEval } from './publicScan';

describe('tablebaseEval', () => {
  it('uses exact WDL values and memoizes the same position', async () => {
    let calls = 0;
    const fen = '8/8/8/4k3/8/8/3RK3/8 w - - 0 1';
    const evaluate = tablebaseEval('white', async () => {
      calls += 1;
      return { category: 'win', moves: [{ uci: 'd2d5', category: 'loss', dtz: 1, dtm: 10 }] };
    });
    await expect(evaluate(fen)).resolves.toEqual({ cp: 100_000, exact: true, uci: 'd2d5' });
    await evaluate(fen);
    expect(calls).toBe(1);
  });

  it('always returns the scanned PLAYER POV even after the move flips turn', async () => {
    const lookup = async (fen: string) => ({
      category: fen.includes(' b ') ? 'loss' : 'win',
      moves: [{ uci: 'd2d5', category: 'loss', dtz: 1, dtm: 10 }],
    });
    const white = tablebaseEval('white', lookup);
    const black = tablebaseEval('black', lookup);
    const wtm = '8/8/8/4k3/8/8/3RK3/8 w - - 0 1';
    const btm = '8/8/8/4k3/8/8/3RK3/8 b - - 0 1';
    expect((await white(wtm)).cp).toBe(100_000);
    expect((await white(btm)).cp).toBe(100_000);
    expect((await black(wtm)).cp).toBe(-100_000);
    expect((await black(btm)).cp).toBe(-100_000);
  });

  it('treats cursed wins and blessed losses as draws, not throwaway wins', async () => {
    const fen = '8/8/8/4k3/8/8/3RK3/8 w - - 98 1';
    const evaluate = tablebaseEval('white', async () => ({ category: 'cursed-win', moves: [] }));
    expect((await evaluate(fen)).cp).toBe(0);
  });

  it('refuses to estimate positions outside seven-piece tablebase coverage', async () => {
    let calls = 0;
    const evaluate = tablebaseEval('white', async () => { calls += 1; return null; });
    const fen = '4k3/ppp5/8/8/8/8/PPP5/4K2R w - - 0 1';
    await expect(evaluate(fen)).resolves.toEqual({ cp: null, exact: false, uci: null });
    expect(calls).toBe(0);
  });
});

describe('verified public report evidence', () => {
  it('shows a verified winning position from a missed win even without one demonstrable blunder', async () => {
    const startFen = '8/8/8/4k3/8/8/3RK3/8 w - - 0 1';
    const chess = new Chess(startFen);
    chess.move('Rd5+');
    chess.move('Ke6');
    const game: RawGame = {
      platform: 'lichess', id: 'example-game', url: 'https://lichess.org/example-game',
      speed: 'rapid', rated: true, pgn: chess.pgn(), white: 'exampleplayer',
      black: 'opponent', winner: 'black', playedAt: '2026-10-14T00:00:00Z',
    };
    const report = await buildPublicScanReport(
      'lichess', 'exampleplayer', [game],
      () => async () => ({ cp: 100_000, exact: true, uci: null }),
      'a9a8df86-57aa-4bbc-ab12-241291233333', new Date('2026-10-15T00:00:00Z'),
    );
    expect(report.gamesScanned).toBe(1);
    expect(report.winningEndgames).toBe(1);
    expect(report.missedWins).toBe(1);
    expect(report.worst).toBeNull(); // No unsupported blame of any move
    expect(report.example).toMatchObject({
      fen: startFen, playerColor: 'white',
      sourceUrl: 'https://lichess.org/example-game',
    });
  });

  it('does not invent a winning example when exact verification did not succeed', async () => {
    const chess = new Chess('8/8/8/4k3/8/8/3RK3/8 w - - 0 1');
    chess.move('Rd5+');
    chess.move('Ke6');
    const game: RawGame = {
      platform: 'lichess', id: 'unverified-game', url: 'https://lichess.org/unverified-game',
      speed: 'rapid', rated: true, pgn: chess.pgn(), white: 'exampleplayer',
      black: 'opponent', winner: 'black', playedAt: null,
    };
    const report = await buildPublicScanReport('lichess', 'exampleplayer', [game],
      () => async () => ({ cp: null, exact: false, uci: null }));
    expect(report.exactEndgamesChecked).toBe(0);
    expect(report.missedWins).toBe(0);
    expect(report.example).toBeNull();
  });
});

describe('evaluationCutoff', () => {
  it('is the launch-plus-budget time when there is no deadline', () => {
    expect(evaluationCutoff(1_000_000)).toBe(1_000_000 + 24_000);
  });

  it('shrinks to the deadline minus the margin when that is earlier than the budget', () => {
    const launchedAt = 1_000_000;
    const deadline = launchedAt + 5_000; // less than the 24s budget
    expect(evaluationCutoff(launchedAt, deadline)).toBe(deadline - 4_000);
  });

  it('keeps the budget cutoff when the deadline is far in the future', () => {
    const launchedAt = 1_000_000;
    const deadline = launchedAt + 1_000_000;
    expect(evaluationCutoff(launchedAt, deadline)).toBe(launchedAt + 24_000);
  });
});

describe('buildPublicScanReport deadline budget', () => {
  it('performs no tablebase lookups once the deadline is already within the margin', async () => {
    const chess = new Chess('8/8/8/4k3/8/8/3RK3/8 w - - 0 1');
    chess.move('Rd5+');
    chess.move('Ke6');
    const game: RawGame = {
      platform: 'lichess', id: 'deadline-game', url: 'https://lichess.org/deadline-game',
      speed: 'rapid', rated: true, pgn: chess.pgn(), white: 'exampleplayer',
      black: 'opponent', winner: 'black', playedAt: '2026-10-14T00:00:00Z',
    };
    // No evalForPlayer override: this exercises the real bounded-lookup path.
    // A deadline this close means the cutoff is already in the past, so
    // boundedLookup short-circuits before ever reaching the network.
    const report = await buildPublicScanReport(
      'lichess', 'exampleplayer', [game], undefined, undefined, new Date(), undefined, Date.now(),
    );
    expect(report.exactEndgamesChecked).toBe(0);
  });
});
