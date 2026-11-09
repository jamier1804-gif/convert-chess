import { describe, expect, it } from 'vitest';
import { THINK_MAX_MS, THINK_MIN_MS, moveEntropy, thinkTimeMs } from './humanThink';
import { pickHumanMove } from './humanPick';

const wide = new Map(Array.from({ length: 12 }, (_, i) => [`a1a${i}`, 1 / 12]));
const obvious = new Map([['e2e4', 0.97], ['d2d4', 0.02], ['c2c4', 0.01]]);

describe('how long Maia thinks', () => {
  it('measures how open the position is', () => {
    expect(moveEntropy(obvious)).toBeLessThan(0.3);
    expect(moveEntropy(wide)).toBeGreaterThan(2.3);
    expect(moveEntropy(null)).toBeGreaterThan(0);
  });
  it('takes longer over an open position than an obvious one', () => {
    const mid = (p: Map<string, number>) => thinkTimeMs({ probabilities: p, ply: 30, random: () => 0.5 });
    expect(mid(wide)).toBeGreaterThan(mid(obvious) * 2);
  });
  it('moves quicker in the opening, and quicker still when the move is forcing', () => {
    const base = { probabilities: wide, random: () => 0.5 };
    expect(thinkTimeMs({ ...base, ply: 4 })).toBeLessThan(thinkTimeMs({ ...base, ply: 30 }));
    expect(thinkTimeMs({ ...base, ply: 30, forcing: true })).toBeLessThan(thinkTimeMs({ ...base, ply: 30 }));
  });
  it('stays within a human range and varies', () => {
    for (const random of [() => 0, () => 0.5, () => 1]) {
      for (const p of [wide, obvious, null]) {
        const ms = thinkTimeMs({ probabilities: p, ply: 20, random });
        expect(ms).toBeGreaterThanOrEqual(THINK_MIN_MS);
        expect(ms).toBeLessThanOrEqual(THINK_MAX_MS);
      }
    }
    expect(thinkTimeMs({ probabilities: wide, ply: 30, random: () => 0 })).not.toBe(thinkTimeMs({ probabilities: wide, ply: 30, random: () => 1 }));
  });
});

describe('Maia can make the mistakes of her level', () => {
  // A low-rated player's likeliest move is not overwhelmingly likely, and the rest are mostly worse.
  const lowLevel = new Map([['good', 0.5], ['ok', 0.3], ['blunder', 0.03]]);
  it('the arcade modes still never sample a long shot', () => {
    for (let i = 0; i < 200; i++) expect(pickHumanMove(['good', 'ok', 'blunder'], lowLevel, () => 0.999)).not.toBe('blunder');
  });
  it('a full game with minShare 0 can', () => {
    expect(pickHumanMove(['good', 'ok', 'blunder'], lowLevel, () => 0.999, 0)).toBe('blunder');
  });
});
