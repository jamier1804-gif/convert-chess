import { describe, expect, it } from 'vitest';
import { MASTERY_PASS_MARK, MASTERY_RUN_SIZE, masteryPassMark, nextMasteryRun, perfectedCount } from './masterySets';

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

describe('masteryPassMark', () => {
  it('passes a full run at MASTERY_PASS_MARK, which a run can actually reach', () => {
    expect(MASTERY_PASS_MARK).toBe(4);
    expect(masteryPassMark(MASTERY_RUN_SIZE)).toBe(MASTERY_PASS_MARK);
    expect(MASTERY_PASS_MARK).toBeLessThanOrEqual(MASTERY_RUN_SIZE);
  });

  it('asks a short run (the set\'s last few) to be solved in full', () => {
    expect(masteryPassMark(1)).toBe(1);
    expect(masteryPassMark(2)).toBe(2);
    expect(masteryPassMark(3)).toBe(3);
    expect(masteryPassMark(4)).toBe(4);
  });

  it('never asks for more than MASTERY_PASS_MARK or less than one', () => {
    expect(masteryPassMark(30)).toBe(MASTERY_PASS_MARK);
    expect(masteryPassMark(0)).toBe(1);
  });
});
