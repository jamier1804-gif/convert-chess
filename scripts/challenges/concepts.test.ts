import { describe, expect, it } from 'vitest';
import {
  squareVerdict,
  kingsInDirectOpposition,
  kingsInDistantOpposition,
  withOtherSideToMove,
  attackerKingFarAwayCandidates,
  fenAfter,
} from './lib/concepts.mjs';

describe('rule of the square geometry', () => {
  it('matches the Rule of the Square lesson positions', () => {
    // Lesson 1: Black's king on a8 is far outside the h-pawn's square.
    expect(squareVerdict('k7/8/8/7P/8/8/8/K7 w - - 0 1')).toBe('promote');
    // Lesson 2: the double step puts the king outside; g3 would let it in.
    expect(squareVerdict('K7/8/8/8/k7/8/6P1/8 w - - 0 1')).toBe('promote');
    expect(squareVerdict('K7/8/8/8/k7/6P1/8/8 b - - 0 1')).toBe('catch');
  });

  it('gives the defending king one extra step when it is its move', () => {
    expect(squareVerdict('8/8/8/6k1/1P6/8/8/7K b - - 0 1')).toBe('catch');
    expect(squareVerdict('8/8/8/6k1/1P6/8/8/7K w - - 0 1')).toBe('promote');
  });

  it('works for Black pawns and ignores other material', () => {
    // Tablebase: Kf1 with White to move draws; with Black to move, b3 wins;
    // from g1 the king is too slow even with the move.
    expect(squareVerdict('7k/8/8/8/1p6/8/8/5K2 w - - 0 1')).toBe('catch');
    expect(squareVerdict('7k/8/8/8/1p6/8/8/5K2 b - - 0 1')).toBe('promote');
    expect(squareVerdict('7k/8/8/8/1p6/8/8/6K1 w - - 0 1')).toBe('promote');
    expect(squareVerdict('8/8/3k4/8/2K5/3P4/3P4/8 w - - 0 1')).toBeNull();
  });

  it('offers the pawn side king far away, farthest corners first', () => {
    const candidates = attackerKingFarAwayCandidates('8/8/8/6k1/1P6/8/8/2K5 b - - 0 1').map((fen) => fen.split(' ')[0]);
    // h1 and h8 are both six squares from b4; a-file corners are nearer.
    expect(candidates.slice(0, 2)).toEqual(['8/8/8/6k1/1P6/8/8/7K', '7K/8/8/6k1/1P6/8/8/8']);
  });
});

describe('opposition geometry', () => {
  it('recognises direct opposition on files and ranks only', () => {
    expect(kingsInDirectOpposition('8/8/4k3/8/4K3/4P3/8/8 b - - 0 1')).toBe(true);
    expect(kingsInDirectOpposition('8/8/8/2k1K3/8/8/4P3/8 b - - 0 1')).toBe(true);
    expect(kingsInDirectOpposition('8/8/3k4/8/2K5/3P4/8/8 w - - 0 1')).toBe(false);
    expect(kingsInDirectOpposition('3k4/8/8/8/3K4/3P4/8/8 b - - 0 1')).toBe(false);
  });

  it('recognises distant opposition: three or five squares between', () => {
    expect(kingsInDistantOpposition('8/3k4/8/8/8/2PK4/8/8 w - - 0 1')).toBe(true); // d7-d3
    expect(kingsInDistantOpposition('8/3k4/8/8/8/8/2P5/3K4 w - - 0 1')).toBe(true); // d7-d1: five between
    expect(kingsInDistantOpposition('3k4/8/8/8/8/8/2P5/3K4 w - - 0 1')).toBe(false); // d8-d1: six between
    expect(kingsInDistantOpposition('8/8/4k3/8/4K3/4P3/8/8 b - - 0 1')).toBe(false); // direct
    expect(kingsInDistantOpposition('8/2k5/8/8/8/2PK4/8/8 b - - 0 1')).toBe(false); // not on a line
  });

  it('flips the side to move and plays moves without throwing', () => {
    expect(withOtherSideToMove('8/8/4k3/8/4K3/4P3/8/8 b - - 0 1')).toBe('8/8/4k3/8/4K3/4P3/8/8 w - - 0 1');
    expect(fenAfter('8/8/3k4/8/2K5/3P4/8/8 w - - 0 1', 'c4d4')).toMatch(/^8\/8\/3k4\/8\/3K4\/3P4\/8\/8 b/);
    expect(fenAfter('8/8/3k4/8/2K5/3P4/8/8 w - - 0 1', 'c4c6')).toBeNull();
  });
});
