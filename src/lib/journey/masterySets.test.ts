import { describe, expect, it } from 'vitest';
import { MASTERY_PASS_MARK, MASTERY_RUN_SIZE, MASTERY_SETS, masteryEvidenceMatches, masteryPassMark, nextMasteryRun, perfectedCount } from './masterySets';

const set = Array.from({ length: 30 }, (_, i) => `p-${i}`);

describe('split mastery sets', () => {
  it.each([
    ['kp-draws', 'sixth-rank'],
    ['king-manoeuvres', 'shouldering-triangulation'],
    ['pawn-play', 'connected-passers', 'outside-passers-reti'],
  ])('partitions the original positions without duplicates', (...skills) => {
    const positions = skills.flatMap((id) => MASTERY_SETS[id]).filter((id) => !id.startsWith('mastery-triangulation-'));
    expect(positions).toHaveLength(30);
    expect(new Set(positions).size).toBe(30);
  });

  it('credits a legacy solve only to the course containing that position', () => {
    const old = { skillId: 'pawn-play', positionId: 'mastery-pawn-play-08' };
    expect(masteryEvidenceMatches('connected-passers', old)).toBe(true);
    expect(masteryEvidenceMatches('pawn-play', old)).toBe(false);
    expect(masteryEvidenceMatches('outside-passers-reti', old)).toBe(false);
    expect(masteryEvidenceMatches('connected-passers', { ...old, skillId: 'connected-passers' })).toBe(true);
  });
});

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
