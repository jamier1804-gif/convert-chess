import { describe, expect, it, vi } from 'vitest';

vi.mock('$lib/engine/sharedStockfish', () => ({ getSharedStockfish: () => { throw new Error('tests pass their own engine'); } }));
const { analyzeGame } = await import('./analyze');

/** A stand-in engine: every position scores level, and the positions in `stall` time out the way the real one can. */
function engine(stall: (fen: string) => boolean) {
  return {
    init: async () => undefined,
    analyze: vi.fn(async (fen: string) => {
      if (stall(fen)) throw new Error('stockfish analyze timed out');
      return [{ uci: '', cp: 20, mate: null, pv: [] }];
    }),
  } as never;
}

describe('analyzeGame', () => {
  it('still grades a game when the engine stalls on one position', async () => {
    const pgn = '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 *';
    let calls = 0;
    const result = await analyzeGame(pgn, { movetimeMs: 10, client: engine(() => ++calls === 3), bookPlies: 0 });
    expect(result.moves).toHaveLength(6);
    // The stalled position keeps the score before it, so it is not graded as a mistake of its own.
    expect(result.moves.every((m) => m.cls !== 'blunder' && m.cls !== 'mistake')).toBe(true);
  });

  it('stops when asked to, rather than carrying on past a stall', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(analyzeGame('1. e4 e5 *', { movetimeMs: 10, client: engine(() => false), signal: controller.signal })).rejects.toThrow();
  });
});
