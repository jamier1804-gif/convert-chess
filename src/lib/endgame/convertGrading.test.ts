import { describe, it, expect } from 'vitest';
import { gradeMoveQuality } from './convertGrading';

describe('gradeMoveQuality', () => {
  it('a small drop while still clearly winning is not a blunder or mistake', () => {
    const quality = gradeMoveQuality(900, 650, 'white', false);
    expect(quality).not.toBe('blunder');
    expect(quality).not.toBe('mistake');
  });

  it('a mate sentinel dropping to a merely-large eval is not a blunder', () => {
    // Both before and after clamp to the same ±1000 ceiling inside winPercent,
    // so a mate score (100000) followed by +1500 reads as zero drop.
    const quality = gradeMoveQuality(100000, 1500, 'white', false);
    expect(quality).not.toBe('blunder');
  });

  it('a tablebase win thrown away to a draw is a blunder', () => {
    const quality = gradeMoveQuality(99990, 0, 'white', false);
    expect(quality).toBe('blunder');
  });

  it('a winning-to-losing swing registers as a clear mistake', () => {
    // NOTE: the win% drop here is ~26 points (winPercent(250)=71.5, winPercent(-50)=45.4),
    // which lands in the 'mistake' band (>=20) rather than 'blunder' (>=30) under the
    // specified thresholds — flagged in the summary rather than silently asserting 'blunder'.
    const quality = gradeMoveQuality(250, -50, 'white', false);
    expect(quality).toBe('mistake');
  });

  it('the engine-best move is always graded best, regardless of eval', () => {
    expect(gradeMoveQuality(-500, -500, 'white', true)).toBe('best');
  });

  it('is symmetric for Black: flipping both cps and the player color yields the same grade', () => {
    const asWhite = gradeMoveQuality(200, -100, 'white', false);
    const asBlack = gradeMoveQuality(-200, 100, 'black', false);
    expect(asBlack).toBe(asWhite);
  });
});
