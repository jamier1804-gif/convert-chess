import { describe, it, expect } from 'vitest';
import { masteryFor, isMastered, MASTERY_TARGET, type MasteryMap, type CategoryMastery } from './mastery';

const bar = (over: Partial<CategoryMastery> = {}): CategoryMastery => ({
  score: 0, attempts: 0, correct: 0, best: 0, since: 'T1', masteredAt: null, ...over,
});

describe('masteryFor', () => {
  it('starts empty for a category never trained', () => {
    expect(masteryFor({}, 'rook', 'T1').score).toBe(0);
  });

  it('resets when the bar belongs to an older diagnosis', () => {
    const map: MasteryMap = { rook: bar({ score: 12, since: 'T0' }) };
    expect(masteryFor(map, 'rook', 'T1').score).toBe(0);   // re-analyzed → fresh goal
    expect(masteryFor(map, 'rook', 'T0').score).toBe(12);  // same diagnosis → kept
  });
});

describe('isMastered', () => {
  it('is only true at the benchmark', () => {
    expect(isMastered(bar({ score: MASTERY_TARGET - 1 }))).toBe(false);
    expect(isMastered(bar({ score: MASTERY_TARGET }))).toBe(true);
  });
});
