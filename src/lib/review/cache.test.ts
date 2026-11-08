import { describe, expect, it } from 'vitest';
import { summarise } from './cache';
import type { ReviewedMove } from './types';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const move = (over: Partial<ReviewedMove>): ReviewedMove => ({
  ply: 1, san: 'x', uci: 'a1a1', color: 'w', fen: START, bestSan: null, bestUci: null, cp: 0, mate: null, loss: 0, cls: 'best', phase: 'opening', ...over,
});

describe('summarise', () => {
  it('keeps only the player\'s moves', () => {
    const s = summarise([move({ color: 'w' }), move({ color: 'b', ply: 2 })], 'w');
    expect(s.moves).toHaveLength(1);
  });

  it('records the tactic the better move was, for a costly move only', () => {
    // Black to move after 1.e4; before white's 2nd move the position has a knight fork available.
    const before = '8/2r3k1/8/8/3N4/8/8/4K3 w - - 0 1';
    const moves = [
      move({ ply: 1, color: 'b', fen: before }),
      move({ ply: 2, color: 'w', fen: before, loss: 30, cls: 'blunder', bestUci: 'd4e6' }),
      move({ ply: 3, color: 'b', fen: before }),
      move({ ply: 4, color: 'w', fen: before, loss: 0, cls: 'best', bestUci: 'd4e6' }),
    ];
    const s = summarise(moves, 'w', START);
    expect(s.moves[0][3]).toBe('fork');
    expect(s.moves[1][3]).toBeUndefined();
  });

  it('uses the starting position for the first move', () => {
    const s = summarise([move({ cls: 'blunder', loss: 40, bestUci: 'e2e4' })], 'w');
    // A costly move in the opening, with no tactic behind it, points at the opening principles.
    expect(s.moves[0]).toEqual(['blunder', 40, 'opening', 'opening-principles']);
  });
});
