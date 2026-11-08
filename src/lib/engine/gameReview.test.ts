import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { reviewPlayerMoves } from './gameReview';

describe('game review', () => {
  it('identifies a white mistake and displays the suggested move', async () => {
    const game = new Chess(); game.move('f3');
    const moves = game.history({ verbose: true });
    const engine = { getBestMove: async (fen: string) => fen === moves[0].before ? { uci: 'e2e4', cp: 40, mate: null } : { uci: 'e7e5', cp: -200, mate: null } };
    const result = await reviewPlayerMoves(moves, 'white', engine, () => {}, () => false);
    expect(result).toMatchObject([{ san: 'f3', best: 'e4', loss: 240 }]);
  });
  it('calculates black mistakes from black’s point of view', async () => {
    const game = new Chess(); game.move('e4'); game.move('f6');
    const moves = game.history({ verbose: true });
    const engine = { getBestMove: async (fen: string) => fen === moves[1].before ? { uci: 'e7e5', cp: 20, mate: null } : { uci: 'd2d4', cp: 220, mate: null } };
    expect(await reviewPlayerMoves(moves, 'black', engine, () => {}, () => false)).toMatchObject([{ san: 'f6', best: 'e5', loss: 200 }]);
  });
  it('does not invent a finding when evaluation is unavailable', async () => {
    const game = new Chess(); game.move('f3');
    const engine = { getBestMove: async () => ({ uci: 'e2e4', cp: null, mate: null }) };
    await expect(reviewPlayerMoves(game.history({ verbose: true }), 'white', engine, () => {}, () => false)).rejects.toThrow('evaluation');
  });
});
