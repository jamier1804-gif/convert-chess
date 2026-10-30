// chooseAttackerMove: among moves that keep the objective advantage,
// prefer the one after which the fewest defender replies hold the draw.

import { describe, it, expect } from 'vitest';
import { Chess } from 'chess.js';
import { chooseAttackerMove } from './holdAttack';
import type { StockfishClient, StockfishLine } from './stockfishClient';

function line(uci: string, cp: number | null, mate: number | null = null): StockfishLine {
  return { uci, cp, mate, pv: [uci] };
}

// A stub engine whose analyze() replies come from a fen -> lines table.
// Anything not in the table returns a single neutral line.
function stubEngine(table: Record<string, StockfishLine[]>): StockfishClient {
  return {
    init: async () => {},
    destroy: () => {},
    stop: () => {},
    getBestMove: async (fen) => (table[fen]?.[0] ?? { uci: '', cp: 0, mate: null }),
    analyze: async (fen, opts) => {
      const rows = table[fen] ?? [line('a1a2', 0)];
      return rows.slice(0, Math.max(1, opts?.multipv ?? 1));
    },
  };
}

const child = (fen: string, uci: string) => {
  const c = new Chess(fen);
  c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length >= 5 ? uci[4] : 'q' });
  return c.fen();
};

describe('chooseAttackerMove', () => {
  // Black (attacker) to move. Two roughly-equal candidates; one leaves the
  // defender many holding replies, the other leaves just one.
  const root = 'k7/8/8/8/8/8/7r/6RK b - - 0 1';
  const easyMove = 'h2h8'; // after this, lots of defender moves hold
  const hardMove = 'a8b7'; // after this, only one holds

  it('picks the move that leaves the defender the fewest saving replies', async () => {
    const easyChild = child(root, easyMove);
    const hardChild = child(root, hardMove);
    const engine = stubEngine({
      [root]: [line(easyMove, -20), line(hardMove, -30)],
      // all five replies comfortably hold
      [easyChild]: [line('x1x2', 0), line('x2x3', 10), line('x3x4', -5), line('x4x5', 20), line('x5x6', -10)],
      // only the first reply holds; the rest are lost for the defender
      [hardChild]: [line('y1y2', 0), line('y2y3', -600), line('y3y4', -700), line('y4y5', -900)],
    });

    const res = await chooseAttackerMove(root, engine, { movetimeMs: 10, probeMovetimeMs: 10 });
    expect(res.uci).toBe(hardMove);
    expect(res.defenderHolds).toBe(1);
  });

  it('takes a forced mate for the attacker immediately', async () => {
    const engine = stubEngine({ [root]: [line('h2h1', null, -3), line('a8b7', -10)] });
    const res = await chooseAttackerMove(root, engine, { movetimeMs: 10, probeMovetimeMs: 10 });
    expect(res.uci).toBe('h2h1');
  });

  it('falls back cleanly when the engine throws', async () => {
    const broken: StockfishClient = {
      init: async () => {},
      destroy: () => {},
      stop: () => {},
      getBestMove: async () => ({ uci: '', cp: 0, mate: null }),
      analyze: async () => {
        throw new Error('engine down');
      },
    };
    const res = await chooseAttackerMove(root, broken, {});
    expect(res.uci).toBeNull();
    expect(res.defenderHolds).toBe(-1);
  });

  it('drops candidates that concede the objective advantage', async () => {
    // hardMove would leave the defender fewer replies, but it throws the
    // win (eval far worse for Black) so it must not be chosen.
    const easyChild = child(root, easyMove);
    const engine = stubEngine({
      [root]: [line(easyMove, -20), line(hardMove, 400)],
      [easyChild]: [line('x1x2', 0), line('x2x3', 10)],
    });
    const res = await chooseAttackerMove(root, engine, { movetimeMs: 10, probeMovetimeMs: 10 });
    expect(res.uci).toBe(easyMove);
  });
});

describe('chooseAttackerMove with chooseAmong', () => {
  const root = 'k7/8/8/8/8/8/7r/6RK b - - 0 1';

  it('lets the chooser pick among the sound candidates only', async () => {
    const engine = stubEngine({ [root]: [line('h2h8', -200), line('a8b7', -190), line('h2g2', 400)] });
    let offered: string[] = [];
    const res = await chooseAttackerMove(root, engine, {
      steer: false,
      chooseAmong: async (ucis) => { offered = ucis; return 'a8b7'; },
    });
    expect(offered).toEqual(['h2h8', 'a8b7']);
    expect(res.uci).toBe('a8b7');
  });

  it('ignores a chooser answer outside the candidates', async () => {
    const engine = stubEngine({ [root]: [line('h2h8', -200), line('h2g2', 400)] });
    const res = await chooseAttackerMove(root, engine, { steer: false, chooseAmong: async () => 'h2g2' });
    expect(res.uci).toBe('h2h8');
  });
});
