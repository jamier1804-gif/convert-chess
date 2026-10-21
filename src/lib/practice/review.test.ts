import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { bestMove, buildReview } from './review';
import type { TablebaseLookup } from './turn';

// Black (learner) to move, White K f4 + P b2. Only Kc4/Kd4 hold; Kc2 loses to b4.
const START = '8/8/8/8/5K2/3k4/1P6/8 b - - 0 1';
const table: Record<string, TablebaseLookup> = {
  '8/8/8/8/5K2/3k4/1P6/8 b': {
    category: 'draw', dtz: 0, moves: [
      { uci: 'd3c4', category: 'draw', dtz: 0 }, { uci: 'd3d4', category: 'draw', dtz: 0 },
      { uci: 'd3c2', category: 'win', dtz: 1 }, { uci: 'd3d2', category: 'win', dtz: 1 },
    ],
  },
  '8/8/8/8/5K2/8/1Pk5/8 w': {
    category: 'win', dtz: 1, moves: [{ uci: 'b2b4', category: 'loss', dtz: -2 }, { uci: 'b2b3', category: 'draw', dtz: 0 }],
  },
};
const lookup = async (fen: string) => {
  const key = fen.split(' ').slice(0, 2).join(' ');
  if (!table[key]) throw new Error('not in stub');
  return table[key];
};

describe('buildReview', () => {
  it('marks the move that changed the result, with the move that kept it', async () => {
    const review = await buildReview({ fen: START, sideToPlay: 'black', moves: ['d3c2'], lookup, continuationPlies: 1 });
    expect(review.start.verdict).toBe('draw');
    expect(review.plies[0]).toMatchObject({ san: 'Kc2', byLearner: true, verdict: 'loss', quality: 'blunder' });
    expect(review.plies[0].better?.san).toBe('Kc4');
    // Best play from there: the double step.
    expect(review.continuation[0]).toMatchObject({ san: 'b4', byLearner: false });
  });

  it('a result-keeping move among several is good, not best', async () => {
    const review = await buildReview({ fen: START, sideToPlay: 'black', moves: ['d3c4'], lookup: async (fen) => {
      const key = fen.split(' ').slice(0, 2).join(' ');
      return table[key] ?? { category: 'draw', dtz: 0, moves: [] };
    }, continuationPlies: 0 });
    expect(review.plies[0].quality).toBe('good');
  });

  it('rejects moves that are not legal', async () => {
    await expect(buildReview({ fen: START, sideToPlay: 'black', moves: ['d3d5'], lookup })).rejects.toThrow();
  });
});

describe('bestMove', () => {
  it('a winning side pushes the pawn rather than shuffling', () => {
    expect(bestMove('8/8/8/8/5K2/8/1Pk5/8 w - - 0 1', table['8/8/8/8/5K2/8/1Pk5/8 w'])?.uci).toBe('b2b4');
  });
});

describe('bestMove for the losing side', () => {
  it('never walks a piece into a free capture to chase the pawn', () => {
    // White Kc6 + Pd6 + Bc3 is winning; Black's rook on h5. Re5, Rd5 and
    // Rc5 sit next to the pawn, but the bishop or king just takes them.
    const fen = 'k7/8/2KP4/7r/8/2B5/8/8 b - - 0 1';
    const moves = new Chess(fen).moves({ verbose: true }).map((move) => ({ uci: move.from + move.to, category: 'win', dtz: 10 }));
    const best = bestMove(fen, { category: 'loss', dtz: -10, moves });
    expect(best).not.toBeNull();
    expect(['h5e5', 'h5d5', 'h5c5', 'h5b5', 'h5a5']).not.toContain(best!.uci);
  });
});

describe('bestMove for the losing side: no exchange sacrifices either', () => {
  it('does not put the rook where a pawn takes it, even if the king takes back (Vancura Rd6?? cxd6)', () => {
    // White Kb5 + Pc5 is winning; Black Ke7 + Rh6. Rd6 sits next to the pawn
    // but cxd6 wins the rook for a pawn; Rc6 just hangs to the king.
    const fen = '8/4k3/7r/1KP5/8/8/8/8 b - - 0 1';
    const moves = new Chess(fen).moves({ verbose: true }).map((move) => ({ uci: move.from + move.to, category: 'win', dtz: 10 }));
    const best = bestMove(fen, { category: 'loss', dtz: -10, moves });
    expect(best).not.toBeNull();
    expect(['h6d6', 'h6c6']).not.toContain(best!.uci);
  });
});

describe('bestMove for the winning side: finish it, do not repeat', () => {
  // White Kd6 + Pb7 + Rh1 against Kf7 + Rb1: every move still wins.
  const fen = '8/1P3k2/3K4/8/8/8/8/1r5R w - - 0 1';
  const allWin = { category: 'win', dtz: 10, moves: new Chess(fen).moves({ verbose: true }).map((move) => ({ uci: move.from + move.to + (move.promotion ?? ''), category: 'loss', dtz: -10 })) } as TablebaseLookup;

  it('queens even when the rook can take the new queen, if the tablebase says it still wins', () => {
    expect(bestMove(fen, allWin)?.uci).toBe('b7b8q');
  });

  it('avoids moves that go back to a position already played', () => {
    const quiet = { ...allWin, moves: allWin.moves.filter((move) => ['h1h2', 'h1h3'].includes(move.uci)) };
    const after = (uci: string) => { const game = new Chess(fen); game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4) }); return game.fen().split(' ').slice(0, 2).join(' '); };
    const first = bestMove(fen, quiet)!.uci;
    const other = first === 'h1h2' ? 'h1h3' : 'h1h2';
    expect(bestMove(fen, quiet, new Set([after(first)]))?.uci).toBe(other);
  });
});
