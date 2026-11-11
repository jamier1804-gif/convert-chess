import { describe, expect, it } from 'vitest';
import { lineMoves, moveNumber, moveTimes, scoreWords } from './lines';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('the analysis board', () => {
  it('reads an engine line as moves', () => {
    const line = lineMoves(START, ['e2e4', 'e7e5', 'g1f3', 'zzzz', 'b8c6']);
    expect(line.map((m) => m.san)).toEqual(['e4', 'e5', 'Nf3']);
    expect(line.map((m) => m.ply)).toEqual([1, 2, 3]);
    expect(moveNumber(line[0], true)).toBe('1.');
    const black = lineMoves('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', ['e7e5']);
    expect(moveNumber(black[0], true)).toBe('1...');
  });
  it('writes scores as Chess.com does', () => {
    expect(scoreWords(407, null)).toBe('+4.07');
    expect(scoreWords(-3, null)).toBe('-0.03');
    expect(scoreWords(0, null)).toBe('0.00');
    expect(scoreWords(null, -2)).toBe('-M2');
  });
  it('works out how long each move took', () => {
    expect(moveTimes('[TimeControl "180+2"]', [180, 179, 150, 175])).toEqual([2, 3, 32, 6]);
    expect(moveTimes('[TimeControl "180+2"]', null)).toBeNull();
  });
});
