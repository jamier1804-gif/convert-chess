import { describe, expect, it } from 'vitest';
import { nextMasteryRun, perfectedCount } from './masterySets';

const set = Array.from({ length: 30 }, (_, i) => `p-${i}`);

describe('nextMasteryRun', () => {
  it('deals every position not perfected yet, so misses stay on the list', () => {
    const solved = set.slice(0, 12);
    expect(nextMasteryRun(set, solved).sort()).toEqual(set.slice(12).sort());
  });

  it('deals in a random order', () => {
    let s = 7;
    const random = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    expect(nextMasteryRun(set, [], random)).not.toEqual(nextMasteryRun(set, [], random));
  });

  it('reviews the whole set once everything is perfected', () => {
    expect(nextMasteryRun(set, set).sort()).toEqual([...set].sort());
  });
});

describe('perfectedCount', () => {
  it('counts only solved positions from the set', () => {
    expect(perfectedCount(set, ['p-1', 'p-2', 'elsewhere'])).toBe(2);
  });
});
