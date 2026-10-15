import { describe, expect, it } from 'vitest';
import { tablebaseEval } from './publicScan';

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
