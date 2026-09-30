import { describe, expect, it } from 'vitest';
import { sideToMoveFromFen, validateGeneratedPosition } from './lib/positionLegality.mjs';

describe('course generation position legality', () => {
  it('accepts a normal legal endgame position', () => {
    expect(validateGeneratedPosition('8/8/8/8/4k3/8/4P3/4K3 w - - 0 1')).toMatchObject({ valid: true, reasons: [] });
  });

  it('accepts a legal position where the side to move is in check', () => {
    expect(validateGeneratedPosition('4k3/8/8/8/8/8/4R3/4K3 b - - 0 1')).toMatchObject({ valid: true, reasons: [] });
  });

  it('rejects a position where the non-moving king is in check', () => {
    expect(validateGeneratedPosition('4k3/8/8/8/8/8/4R3/4K3 w - - 0 1')).toMatchObject({
      valid: false,
      reasons: ['OPPOSITE_SIDE_IN_CHECK'],
    });
  });

  it('rejects adjacent kings explicitly', () => {
    const result = validateGeneratedPosition('8/8/8/8/8/4k3/4K3/8 w - - 0 1');
    expect(result.valid).toBe(false);
    expect(result.reasons).toContain('KINGS_ADJACENT');
    expect(result.reasons).toContain('OPPOSITE_SIDE_IN_CHECK');
  });

  it('derives side-to-move metadata from the FEN', () => {
    expect(sideToMoveFromFen('8/8/8/8/4k3/8/4P3/4K3 w - - 0 1')).toBe('white');
    expect(sideToMoveFromFen('8/8/8/8/4k3/8/4P3/4K3 b - - 0 1')).toBe('black');
  });
});
