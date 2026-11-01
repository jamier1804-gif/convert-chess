import { describe, expect, it } from 'vitest';
import { MASTERY_RUN_SIZE, nextMasteryRun, perfectedCount } from './masterySets';

const set = Array.from({ length: 30 }, (_, i) => `p-${i}`);

describe('nextMasteryRun', () => {
  it('deals a short run of the positions not perfected yet, in the set order, so a miss comes back next', () => {
    const solved = set.slice(0, 12);
    expect(nextMasteryRun(set, solved)).toEqual(set.slice(12, 12 + MASTERY_RUN_SIZE));
    expect(nextMasteryRun(set, ['p-0', 'p-2'])).toEqual(['p-1', 'p-3', 'p-4', 'p-5', 'p-6']);
  });

  it('deals what is left when fewer than a run remain', () => {
    expect(nextMasteryRun(set, set.slice(0, 28))).toEqual(['p-28', 'p-29']);
  });

  it('reviews a random run of the set once everything is perfected', () => {
    const run = nextMasteryRun(set, set);
    expect(run).toHaveLength(MASTERY_RUN_SIZE);
    expect(run.every((id) => set.includes(id))).toBe(true);
  });
});

describe('perfectedCount', () => {
  it('counts only solved positions from the set', () => {
    expect(perfectedCount(set, ['p-1', 'p-2', 'elsewhere'])).toBe(2);
  });
});
