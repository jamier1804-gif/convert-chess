import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import pool from '../../../static/pools/tactics-starter.json';

describe('tactics starter positions', () => {
  it('has legal complete lines for every starter pattern', () => {
    for (const theme of ['fork', 'pin', 'skewer'] as const) {
      expect(pool[theme]).toHaveLength(8);
      for (const puzzle of pool[theme]) {
        const game = new Chess(puzzle.fen);
        expect(puzzle.moves.length).toBeGreaterThanOrEqual(2);
        for (const uci of puzzle.moves) expect(game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })).toBeTruthy();
      }
    }
  });
});
