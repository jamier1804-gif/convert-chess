import { describe, expect, it } from 'vitest';
import { legalMoves } from './stockfishClient';

describe('legalMoves: telling a late engine answer from the real one', () => {
  it('lists the legal moves of the side to move, as UCI', () => {
    const moves = legalMoves('r3kb1R/1pp2p1Q/p1n1q3/3p2B1/3p4/2N1PP2/PPP5/2K5 w q - 0 22')!;
    expect(moves.has('h8f8')).toBe(true);
    // A Black king move answered for a White-to-move position is an earlier search's result.
    expect(moves.has('e8d7')).toBe(false);
  });
  it('keeps promotions apart', () => {
    const moves = legalMoves('8/P7/8/8/8/8/8/k6K w - - 0 1')!;
    expect(moves.has('a7a8q')).toBe(true);
    expect(moves.has('a7a8')).toBe(false);
  });
  it('filters nothing for a position it cannot read', () => {
    expect(legalMoves('not a fen')).toBeNull();
  });
});
