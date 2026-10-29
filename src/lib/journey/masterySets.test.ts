import { describe, expect, it } from 'vitest';
import { MASTERY_RUN_SIZE, nextMasteryRun } from './masterySets';

const set = Array.from({ length: 30 }, (_, i) => `p-${i}`);

describe('nextMasteryRun', () => {
  it('deals a batch, not the whole set', () => {
    const run = nextMasteryRun(set, []);
    expect(run).toHaveLength(MASTERY_RUN_SIZE);
    expect(new Set(run).size).toBe(MASTERY_RUN_SIZE);
  });

  it('only deals positions not solved yet, so misses come back', () => {
    const solved = set.slice(0, 25);
    expect(nextMasteryRun(set, solved).sort()).toEqual(set.slice(25).sort());
  });

  it('deals in a random order', () => {
    let s = 7;
    const random = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const a = nextMasteryRun(set, [], random);
    const b = nextMasteryRun(set, [], random);
    expect(a).not.toEqual(b);
  });

  it('reviews a random batch once everything is solved', () => {
    const run = nextMasteryRun(set, set);
    expect(run).toHaveLength(MASTERY_RUN_SIZE);
    for (const id of run) expect(set).toContain(id);
  });
});
