import { describe, expect, it } from 'vitest';
import { accuracy, classify, isSacrifice, materialBalance, moveLoss, phaseOf, refineClass, refineSwings, scoreToCp, winPercent } from './grade';
import type { ReviewedMove } from './types';

describe('grade', () => {
  it('maps mates beyond any centipawn score, nearer mates higher', () => {
    expect(scoreToCp(null, 2)).toBeGreaterThan(scoreToCp(null, 5));
    expect(scoreToCp(null, -3)).toBeLessThan(-9000);
    expect(scoreToCp(120, null)).toBe(120);
  });

  it('win percent is symmetric around zero', () => {
    expect(winPercent(0)).toBeCloseTo(50);
    expect(winPercent(300) + winPercent(-300)).toBeCloseTo(100);
  });

  it('counts a drop from the mover’s side, not White’s', () => {
    // Black was +2 (cp -200), then the eval swings to +0: Black lost ground.
    expect(moveLoss(-200, 0, 'b')).toBeGreaterThan(10);
    // The same swing is an improvement for White.
    expect(moveLoss(-200, 0, 'w')).toBe(0);
  });

  it('classifies by size of loss', () => {
    expect(classify(0, true)).toBe('best');
    expect(classify(3, false)).toBe('good');
    expect(classify(7, false)).toBe('inaccuracy');
    expect(classify(15, false)).toBe('mistake');
    expect(classify(40, false)).toBe('blunder');
  });

  it('accuracy is 100-ish for perfect play and falls with losses', () => {
    const mk = (loss: number): ReviewedMove => ({ ply: 1, san: 'e4', uci: 'e2e4', color: 'w', fen: '', bestSan: null, bestUci: null, cp: 0, mate: null, loss, cls: 'best', phase: 'opening' });
    expect(accuracy([mk(0)], 'w')).toBeGreaterThan(99);
    expect(accuracy([mk(30)], 'w')!).toBeLessThan(accuracy([mk(5)], 'w')!);
    expect(accuracy([mk(0)], 'b')).toBeNull();
  });

  it('tells the phases apart', () => {
    const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    expect(phaseOf(start, 4)).toBe('opening');
    expect(phaseOf(start, 30)).toBe('middlegame');
    expect(phaseOf('8/5pk1/6p1/8/3R4/6P1/5PK1/3r4 w - - 0 40', 80)).toBe('endgame');
  });

  it('labels theory, missed wins and sacrifices like Chess.com', () => {
    const base = { color: 'w' as const, cpBefore: 20, cpAfter: 20, ply: 3, sacrifice: false };
    expect(refineClass({ ...base, base: 'best' })).toBe('book');
    expect(refineClass({ ...base, base: 'best', ply: 20 })).toBe('best');
    expect(refineClass({ ...base, base: 'best', ply: 20, bookPlies: 24 })).toBe('book');
    // Winning (+6) and drifting to roughly equal-plus (+0.5): a missed win, not a plain blunder.
    expect(refineClass({ ...base, base: 'mistake', ply: 40, cpBefore: 600, cpAfter: 50 })).toBe('missedwin');
    // The same swing from an equal position is just a mistake.
    expect(refineClass({ ...base, base: 'mistake', ply: 40, cpBefore: 50, cpAfter: -250 })).toBe('mistake');
    expect(refineClass({ ...base, base: 'best', ply: 30, sacrifice: true })).toBe('brilliant');
    expect(refineClass({ ...base, base: 'good', ply: 30, sacrifice: true })).toBe('good');
  });

  it('spots a lasting material sacrifice but not an exchange', () => {
    const before = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    expect(materialBalance(before)).toBe(0);
    const down = '1nbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQk - 0 1'; // Black lost a rook
    // Black is the one who lost the rook, so it only counts as a sacrifice for Black.
    expect(isSacrifice([before, before, before, down], 0, 'b', 'n', false)).toBe(true);
    expect(isSacrifice([before, before, before, down], 0, 'w', 'n', false)).toBe(false);
    // Material back level by the third ply: an exchange, not a sacrifice.
    expect(isSacrifice([before, down, down, before], 0, 'b', 'n', false)).toBe(false);
    const whiteDown = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/1NBQKBNR w Kkq - 0 1';
    expect(isSacrifice([before, before, before, whiteDown], 0, 'w', 'n', false)).toBe(true);
    expect(isSacrifice([before, before, before, whiteDown], 0, 'w', 'p', false)).toBe(false);
  });
});

describe('refineSwings: a deeper look around every big swing', () => {
  it('re-searches the two positions before a swing and the one after, then follows a swing the deeper look opens', async () => {
    // Positions 0..5. The quick pass saw the drop only at position 4.
    const cps = [0, 0, 0, 0, -800, -800];
    const searched: number[] = [];
    // The deeper look at position 3 finds the drop was already there, which opens a swing between 2 and 3.
    const deeper: Record<number, number> = { 3: -800 };
    await refineSwings(cps, [false, false, false, false, false, false], async (i) => { searched.push(i); cps[i] = deeper[i] ?? cps[i]; });
    expect(searched.sort()).toEqual([1, 2, 3, 4]);
    expect(cps).toEqual([0, 0, 0, -800, -800, -800]);
  });

  it('never searches a finished position', async () => {
    const searched: number[] = [];
    await refineSwings([0, 10000], [false, true], async (i) => { searched.push(i); });
    expect(searched).toEqual([0]);
  });
});
