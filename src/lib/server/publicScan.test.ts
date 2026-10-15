import { describe, expect, it } from 'vitest';
import { tablebaseEval } from './publicScan';

describe('tablebaseEval', () => {
  it('uses exact WDL values and memoizes the same position', async () => {
    let calls = 0;
    const fen = '8/8/8/4k3/8/8/3RK3/8 w - - 0 1';
    const evaluate = tablebaseEval(async () => {
      calls += 1;
      return { category: 'win', moves: [{ uci: 'd2d5', category: 'loss', dtz: 1, dtm: 10 }] };
    });
    await expect(evaluate(fen)).resolves.toEqual({ cp: 100_000, exact: true, uci: 'd2d5' });
    await evaluate(fen);
    expect(calls).toBe(1);
  });

  it('refuses to estimate positions outside seven-piece tablebase coverage', async () => {
    let calls = 0;
    const evaluate = tablebaseEval(async () => { calls += 1; return null; });
    const fen = '4k3/ppp5/8/8/8/8/PPP5/4K2R w - - 0 1';
    await expect(evaluate(fen)).resolves.toEqual({ cp: null, exact: false, uci: null });
    expect(calls).toBe(0);
  });
});
